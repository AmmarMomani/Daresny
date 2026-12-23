const asyncHandler = require('express-async-handler');
const Rating = require('../models/ratingModel');
const User = require('../models/userModel');
const Lecture = require('../models/lectureModel');
const Reservation = require('../models/reservationModel');
const { HttpError } = require('../utils/http');

/** POST /api/rating/addRating */
exports.addRating = asyncHandler(async (req, res) => {
  const { reservationId, rating } = req.body;
  const review = typeof req.body.review === 'string' ? req.body.review.trim().slice(0, 1000) : '';
  if (typeof reservationId !== 'string') throw new HttpError(400, 'Reservation ID is required.');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, 'Choose between 1 and 5 stars.');

  const reservation = await Reservation.findById(reservationId);
  if (!reservation) throw new HttpError(404, 'Reservation not found.');
  if (reservation.studentId.toString() !== req.user.id) throw new HttpError(403, 'You can only rate your own lessons.');

  // The student often leaves first, so the lesson may still be in progress.
  const attended = reservation.studentJoinTime && reservation.teacherJoinTime;
  if (!attended || !['in-progress', 'completed'].includes(reservation.status)) {
    throw new HttpError(409, 'You can rate a lesson after attending it.');
  }
  if (await Rating.exists({ reservationId })) throw new HttpError(400, 'You already rated this lesson.');

  const { teacherId, lectureId } = reservation;
  const newRating = await Rating.create({ teacherId, studentId: req.user.id, lectureId, reservationId, rating, review });

  const [summary] = await Rating.aggregate([
    { $match: { teacherId } },
    { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Promise.all([
    User.updateOne({ _id: teacherId }, {
      $set: { avarigeRatingIfTeacher: summary.average, ratingTimesIfTeacher: summary.count },
    }),
    Lecture.updateOne({ _id: lectureId }, { $set: { rate: rating }, ...(review && { $push: { comments: review } }) }),
  ]);
  res.status(201).json({ message: 'Rating added successfully', rating: newRating });
});

/** GET /api/rating/getRating/:teacherId */
exports.getRating = asyncHandler(async (req, res) => {
  const teacher = await User.findOne({ _id: req.params.teacherId, role: 'teacher' });
  if (!teacher) throw new HttpError(404, 'Teacher not found.');
  const ratings = await Rating.find({ teacherId: teacher._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .select('rating review createdAt lectureId')
    .populate('lectureId', 'title course');
  res.json({
    ratings,
    averageRating: teacher.avarigeRatingIfTeacher,
    ratingTimes: teacher.ratingTimesIfTeacher,
    givenLecture: teacher.lecturesGiven,
  });
});

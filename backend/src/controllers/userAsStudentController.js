const asyncHandler = require('express-async-handler');
const User = require('../models/userModel');
const Lecture = require('../models/lectureModel');
const { availableLecturesPipeline, paginate } = require('../services/lectureSearch');
const { HttpError, pagination, isPositiveAmount } = require('../utils/http');

const PUBLIC_TEACHER = 'userName lecturesGiven ratingTimesIfTeacher avarigeRatingIfTeacher';
const MAX_TOP_UP = 10000;

/** GET /api/student/getTeacherData/:teacherId */
exports.getTeacherDataForStudent = asyncHandler(async (req, res) => {
  const teacher = await User.findOne({ _id: req.params.teacherId, role: 'teacher' }).select(`${PUBLIC_TEACHER} role`);
  if (!teacher) throw new HttpError(404, 'Teacher not found.');
  res.json({ teacher });
});

/** GET /api/student/getTeachers?page&limit&category&search&courseType&rating */
exports.getAllTeachersWithAvailableLectures = asyncHandler(async (req, res) => {
  const { limit, skip } = pagination(req.query);
  const pipeline = [
    ...availableLecturesPipeline(req.query),
    {
      $group: {
        _id: '$teacher._id',
        userName: { $first: '$teacher.userName' },
        avarigeRatingIfTeacher: { $first: '$teacher.avarigeRatingIfTeacher' },
        ratingTimesIfTeacher: { $first: '$teacher.ratingTimesIfTeacher' },
        categories: { $addToSet: { _id: '$category._id', name: '$category.name' } },
        courseTypes: { $addToSet: '$courseType' },
        lectureCount: { $sum: 1 },
        nextAppointment: { $min: '$appointment' },
        minPrice: { $min: '$price' },
      },
    },
    { $sort: { userName: 1, _id: 1 } },
  ];
  const { data, total } = await paginate(Lecture, pipeline, { skip, limit });
  res.json({ success: true, length: data.length, totalPages: Math.ceil(total / limit), data });
});

/** GET /api/student/getTeacherLectures/:teacherId */
exports.getTeacherLectures = asyncHandler(async (req, res) => {
  const teacher = await User.findOne({ _id: req.params.teacherId, role: 'teacher' }).select(PUBLIC_TEACHER);
  if (!teacher) throw new HttpError(404, 'Teacher not found.');

  const lectures = await Lecture.find({
    teacher: teacher._id,
    status: 'available',
    appointment: { $gt: new Date() },
  })
    .sort({ appointment: 1 })
    .populate('category', 'name')
    .select('title course price description appointment period courseType category status');
  res.json({ success: true, length: lectures.length, teacher, data: lectures });
});

/** GET /api/student/profileData */
exports.profileData = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .select('userName email lecturesTaken balance lastThreeLecturesForStudent role createdAt')
    .populate({ path: 'lastThreeLecturesForStudent.lectureId', populate: { path: 'category', select: 'name' } });
  res.json({ success: true, user });
});

/** POST /api/student/addBalance. Simulated: no payment provider is connected. */
exports.addBalance = asyncHandler(async (req, res) => {
  const { amount } = req.body;
  if (!isPositiveAmount(amount) || amount > MAX_TOP_UP) {
    throw new HttpError(400, `Enter an amount between 1 and ${MAX_TOP_UP} JOD.`);
  }
  const user = await User.findByIdAndUpdate(req.user.id, { $inc: { balance: amount } }, { returnDocument: 'after' });
  res.json({ success: true, message: 'Balance added successfully', balance: user.balance });
});

const asyncHandler = require('express-async-handler');
const User = require('../models/userModel');
const Lecture = require('../models/lectureModel');
const Reservation = require('../models/reservationModel');
const { committedAmount, releaseLecture } = require('../services/reservationService');
const { notifyReservationRequested, notifyReservationConfirmed, inBackground } = require('../services/notificationService');
const { HttpError, pagination } = require('../utils/http');

const LECTURE_DETAILS = {
  path: 'lectureId',
  select: 'title course appointment period price description category courseType status',
  populate: { path: 'category', select: 'name' },
};

const findOwn = async (id, field, userId) => {
  if (typeof id !== 'string') throw new HttpError(400, 'Reservation ID is required.');
  const reservation = await Reservation.findById(id);
  if (!reservation) throw new HttpError(404, 'Reservation not found.');
  if (reservation[field].toString() !== userId) throw new HttpError(403, 'This is not your reservation.');
  return reservation;
};

/** POST /api/reservation/addNewReservation */
exports.addReservation = asyncHandler(async (req, res) => {
  const studentId = req.user.id;
  const { lectureId } = req.body;
  if (typeof lectureId !== 'string') throw new HttpError(400, 'Lecture ID is required.');

  const lecture = await Lecture.findById(lectureId);
  if (!lecture) throw new HttpError(404, 'Lesson not found.');

  const [student, committed] = await Promise.all([
    User.findById(studentId).select('balance'),
    committedAmount(studentId),
  ]);
  if (student.balance - committed < lecture.price) {
    throw new HttpError(400, 'Your balance does not cover this lesson and the ones you already booked. Add balance from your profile.');
  }

  // Claim the lecture atomically so two students cannot book the same one.
  const reservation = new Reservation({ studentId, teacherId: lecture.teacher, lectureId });
  const claimed = await Lecture.findOneAndUpdate(
    { _id: lectureId, status: 'available', appointment: { $gt: new Date() } },
    { $set: { status: 'reserved' }, $push: { reservationId: reservation._id } }
  );
  if (!claimed) throw new HttpError(400, 'This lesson is no longer available.');

  try {
    await reservation.save();
  } catch (error) {
    await releaseLecture(reservation);
    throw error;
  }

  res.status(201).json({ success: true, message: 'Reservation created successfully', reservation });
  inBackground(notifyReservationRequested(reservation, lecture));
});

/** GET /api/reservation/getPendingReservationsForTeacher */
exports.getPendingReservationsForTeacher = asyncHandler(async (req, res) => {
  const reservations = await Reservation.find({ teacherId: req.user.id, status: 'pending' })
    .sort({ createdAt: 1 })
    .populate('studentId', 'userName')
    .populate(LECTURE_DETAILS);
  res.json({ message: 'Reservations retrieved successfully', length: reservations.length, reservations });
});

/** GET /api/reservation/getSpecificReservation/:id */
exports.getSpecificReservation = asyncHandler(async (req, res) => {
  const reservation = await findOwn(req.params.id, 'teacherId', req.user.id);
  await reservation.populate([{ path: 'studentId', select: 'userName email' }, LECTURE_DETAILS]);
  res.json(reservation);
});

/** POST /api/reservation/confirmationReservation with status "confirmed" or "rejected" */
exports.confirmOrRejectReservation = asyncHandler(async (req, res) => {
  const { reservationId, status } = req.body;
  if (!['confirmed', 'rejected'].includes(status)) {
    throw new HttpError(400, 'Invalid status. Use "confirmed" or "rejected".');
  }
  await findOwn(reservationId, 'teacherId', req.user.id);

  const reservation = await Reservation.findOneAndUpdate(
    { _id: reservationId, status: 'pending' },
    { $set: { status } },
    { returnDocument: 'after' }
  );
  if (!reservation) throw new HttpError(409, 'This request was already answered or canceled.');

  if (status === 'rejected') {
    await releaseLecture(reservation);
  } else {
    const lecture = await Lecture.findById(reservation.lectureId);
    inBackground(notifyReservationConfirmed(reservation, lecture));
  }
  res.json({ success: true, message: `Reservation ${status} successfully` });
});

const listReservations = ({ ownerField, otherField, statuses }) => asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = { [ownerField]: req.user.id, status: { $in: statuses } };
  const [totalItems, reservations] = await Promise.all([
    Reservation.countDocuments(filter),
    Reservation.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate(otherField, 'userName email')
      .populate(LECTURE_DETAILS),
  ]);
  res.json({
    success: true,
    page,
    limit,
    totalItems,
    totalPages: Math.ceil(totalItems / limit),
    reservationsCount: reservations.length,
    reservations,
  });
});

/** GET /api/reservation/getConfirmedReservationsForTeacher */
exports.getReservationsForTeacher = listReservations({
  ownerField: 'teacherId', otherField: 'studentId', statuses: ['confirmed', 'in-progress'],
});
/** GET /api/reservation/getConfirmedReservationsForStudent */
exports.getReservationsForStudent = listReservations({
  ownerField: 'studentId', otherField: 'teacherId', statuses: ['pending', 'confirmed', 'in-progress'],
});

/** POST /api/reservation/cancelReservation */
exports.cancelReservation = asyncHandler(async (req, res) => {
  const { reservationId } = req.body;
  await findOwn(reservationId, `${req.user.role}Id`, req.user.id);

  const reservation = await Reservation.findOneAndUpdate(
    { _id: reservationId, status: { $in: ['pending', 'confirmed'] } },
    { $set: { status: 'canceled', cancelledBy: req.user.role } },
    { returnDocument: 'after' }
  );
  if (!reservation) throw new HttpError(409, 'This lesson has already started or ended, so it cannot be canceled.');

  await releaseLecture(reservation);
  res.json({ success: true, message: 'Reservation canceled successfully', reservation });
});

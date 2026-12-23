const asyncHandler = require('express-async-handler');
const User = require('../models/userModel');
const Lecture = require('../models/lectureModel');
const Reservation = require('../models/reservationModel');
const { HttpError, queryString } = require('../utils/http');

const dateRange = (query) => {
  const range = {};
  for (const [name, operator] of [['startDate', '$gte'], ['endDate', '$lte']]) {
    const value = queryString(query[name]);
    if (!value) continue;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw new HttpError(400, `Invalid ${name}.`);
    range[operator] = date;
  }
  return range;
};

const countByDay = (Model, match, field, outputName) =>
  Model.aggregate([
    { $match: match },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: `$${field}` } }, count: { $sum: 1 } } },
    { $project: { _id: 0, date: '$_id', [outputName]: '$count' } },
    { $sort: { date: 1 } },
  ]);

/** GET /api/statistics/totalUsersCount */
exports.getUsersCount = asyncHandler(async (req, res) => {
  const [studentsCount, teachersCount] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'teacher' }),
  ]);
  res.json({ success: true, data: { studentsCount, teachersCount } });
});

/** GET /api/statistics/availableLecturesCount */
exports.getAvailableLecturesCount = asyncHandler(async (req, res) => {
  const availableLecturesCount = await Lecture.countDocuments({ status: 'available', appointment: { $gt: new Date() } });
  res.json({ success: true, data: { availableLecturesCount } });
});

/** GET /api/statistics/inProgressReservationsCount */
exports.getInProgressReservationsCount = asyncHandler(async (req, res) => {
  const inProgressReservationsCount = await Reservation.countDocuments({ status: 'in-progress' });
  res.json({ success: true, data: { inProgressReservationsCount } });
});

/** GET /api/statistics/availableLectureCountsByDate?startDate&endDate (from now by default) */
exports.getAvailableLectureCountsByDate = asyncHandler(async (req, res) => {
  const appointment = { $gte: new Date(), ...dateRange(req.query) };
  const data = await countByDay(Lecture, { status: 'available', appointment }, 'appointment', 'availableLectures');
  res.json({ success: true, data });
});

/** GET /api/statistics/completedReservationsByDate?startDate&endDate */
exports.getCompletedReservationsByDate = asyncHandler(async (req, res) => {
  const completedTime = { $ne: null, ...dateRange(req.query) };
  const data = await countByDay(Reservation, { status: 'completed', completedTime }, 'completedTime', 'completedReservations');
  res.json({ success: true, data });
});

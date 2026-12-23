const asyncHandler = require('express-async-handler');
const Lecture = require('../models/lectureModel');
const User = require('../models/userModel');
const { HttpError, isPositiveAmount } = require('../utils/http');

const sumRevenue = async (filter) => {
  const lectures = await Lecture.find({ ...filter, status: 'completed' }).select('price');
  return lectures.reduce((total, lecture) => total + lecture.price, 0);
};

/** GET /api/teacher/totalDoneLectures */
exports.getTotalDoneLectures = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('lecturesGiven');
  res.json({ success: true, totalLectures: user.lecturesGiven });
});

/** GET /api/teacher/totalRevenues */
exports.getTotalRevenue = asyncHandler(async (req, res) => {
  res.json({ success: true, totalRevenue: await sumRevenue({ teacher: req.user.id }) });
});

/** GET /api/teacher/totalRevenuesLastMonth (the previous calendar month) */
exports.getTotalRevenueLastMonth = asyncHandler(async (req, res) => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const end = new Date(now.getFullYear(), now.getMonth(), 1);
  const totalRevenue = await sumRevenue({ teacher: req.user.id, appointment: { $gte: start, $lt: end } });
  res.json({ success: true, totalRevenue });
});

/** POST /api/teacher/withdrawBalance. Simulated: no money leaves the platform. */
exports.withdrawBalance = asyncHandler(async (req, res) => {
  const { amount } = req.body;
  if (!isPositiveAmount(amount)) throw new HttpError(400, 'Enter an amount greater than zero.');

  // The balance check is part of the update, so two requests cannot overdraw it.
  const user = await User.findOneAndUpdate(
    { _id: req.user.id, balance: { $gte: amount } },
    { $inc: { balance: -amount } },
    { returnDocument: 'after' }
  );
  if (!user) throw new HttpError(400, 'Your balance is lower than this amount.');
  res.json({ success: true, message: `Withdrawal of ${amount} JOD successful.`, remainingBalance: user.balance });
});

/** GET /api/teacher/profileData */
exports.profileData = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .select('userName email lecturesGiven balance lastThreeLecturesForTeacher avarigeRatingIfTeacher ratingTimesIfTeacher role createdAt')
    .populate({ path: 'lastThreeLecturesForTeacher.lectureId', populate: { path: 'category', select: 'name' } });
  res.json({ success: true, user });
});

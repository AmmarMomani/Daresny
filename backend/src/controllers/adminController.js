const asyncHandler = require('express-async-handler');
const User = require('../models/userModel');
const Reservation = require('../models/reservationModel');
const { HttpError, queryString, escapeRegex, pagination } = require('../utils/http');

const LISTED_ROLES = ['student', 'teacher'];
const SORT_FIELDS = ['userName', 'email', 'role', 'createdAt', 'updatedAt'];

/** GET /api/admin/all-users?page&limit&role&search&sortBy&sortOrder */
exports.getAllUsers = asyncHandler(async (req, res) => {
  const { limit, skip } = pagination(req.query, 10);
  const role = queryString(req.query.role).toLowerCase();
  const search = queryString(req.query.search);
  const sortBy = SORT_FIELDS.includes(req.query.sortBy) ? req.query.sortBy : 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 'asc' : 'desc';

  if (role && !LISTED_ROLES.includes(role)) throw new HttpError(400, 'Role must be student or teacher.');

  const filter = { role: role || { $in: LISTED_ROLES } };
  if (search) {
    const pattern = { $regex: escapeRegex(search), $options: 'i' };
    filter.$or = [{ email: pattern }, { userName: pattern }];
  }

  const [users, totalUsers] = await Promise.all([
    User.find(filter).select('-password').sort({ [sortBy]: sortOrder, _id: 1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, totalPages: Math.ceil(totalUsers / limit), totalUsers, data: { users } });
});

/** GET /api/admin/users-stats */
exports.getUsersStats = asyncHandler(async (req, res) => {
  const [students, teachers] = await Promise.all(
    LISTED_ROLES.map((role) => User.countDocuments({ role }))
  );
  res.json({ success: true, data: { total: students + teachers, students, teachers } });
});

const setBlocked = (isBlocked) => asyncHandler(async (req, res) => {
  const { userId } = req.body;
  if (typeof userId !== 'string') throw new HttpError(400, 'User ID is required.');
  const user = await User.findOneAndUpdate(
    { _id: userId, role: { $in: LISTED_ROLES } },
    { $set: { isBlocked } }
  );
  if (!user) throw new HttpError(404, 'User not found.');
  res.json({ success: true, message: `User has been ${isBlocked ? 'blocked' : 'unblocked'} successfully` });
});

/** POST /api/admin/block-user */
exports.blockUser = setBlocked(true);
/** POST /api/admin/unblock-user */
exports.unblockUser = setBlocked(false);

/** GET /api/admin/user-lectures-history/:userId */
exports.getUserLecturesHistory = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId).select('role');
  if (!user) throw new HttpError(404, 'User not found.');

  const filter = user.role === 'teacher' ? { teacherId: user._id } : { studentId: user._id };
  const reservations = await Reservation.find(filter)
    .sort({ createdAt: -1 })
    .populate('studentId', 'userName email')
    .populate({
      path: 'lectureId',
      populate: [
        { path: 'teacher', select: 'userName email' },
        { path: 'category', select: 'name' },
      ],
    });
  res.json({ success: true, data: reservations });
});

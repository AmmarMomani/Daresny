const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');
const User = require('../models/userModel');
const { HttpError } = require('../utils/http');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SIGN_UP_ROLES = ['student', 'teacher'];

const checkName = (name) => {
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 50) {
    throw new HttpError(400, 'Name must be between 2 and 50 characters.');
  }
  return name.trim();
};
const checkEmail = (email) => {
  if (typeof email !== 'string' || email.length > 100 || !EMAIL.test(email.trim())) {
    throw new HttpError(400, 'Enter a valid email address.');
  }
  return email.trim().toLowerCase();
};
const checkPassword = (password) => {
  // bcrypt ignores everything after 72 bytes.
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new HttpError(400, 'Password must be between 8 and 72 characters.');
  }
  return password;
};

const signToken = (user) =>
  jwt.sign(
    { id: user._id, name: user.userName, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );

// Older accounts may have been saved with capital letters in the email.
const findByEmail = (email) => User.findOne({ email: { $in: [email.trim(), email.trim().toLowerCase()] } });

/** POST /api/user/register */
exports.registerUser = asyncHandler(async (req, res) => {
  const userName = checkName(req.body.userName);
  const email = checkEmail(req.body.email);
  const password = checkPassword(req.body.password);
  const { role } = req.body;
  if (!SIGN_UP_ROLES.includes(role)) {
    throw new HttpError(400, 'Choose whether you are a student or a teacher.');
  }
  if (await findByEmail(req.body.email)) throw new HttpError(400, 'This email is already registered.');

  const user = await User.create({ userName, email, password: await bcrypt.hash(password, 10), role });
  res.status(201).json({ message: 'User registered successfully', token: signToken(user) });
});

/** POST /api/user/login */
exports.loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    throw new HttpError(400, 'Enter your email and password.');
  }
  const user = await findByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(401, 'The email or password is incorrect.');
  }
  if (user.isBlocked) throw new HttpError(403, 'Your account is blocked.');
  res.json({ message: 'Login successful', token: signToken(user) });
});

/** PUT /api/user/editAccountInfo. Changing the password needs the current one. */
exports.editAccountInfo = asyncHandler(async (req, res) => {
  const { name, email, password, currentPassword } = req.body;
  const user = await User.findById(req.user.id);

  if (!name && !email && !password) throw new HttpError(400, 'There is nothing to update.');
  if (name) user.userName = checkName(name);
  if (email) {
    const newEmail = checkEmail(email);
    if (await User.exists({ email: newEmail, _id: { $ne: user._id } })) {
      throw new HttpError(400, 'This email is already in use.');
    }
    user.email = newEmail;
  }
  if (password) {
    checkPassword(password);
    if (typeof currentPassword !== 'string' || !(await bcrypt.compare(currentPassword, user.password))) {
      throw new HttpError(400, 'Your current password is incorrect.');
    }
    user.password = await bcrypt.hash(password, 10);
  }
  await user.save();
  res.json({ success: true, message: 'Account information updated successfully', token: signToken(user) });
});

/** GET /api/user/userBalance */
exports.getUserBalance = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('balance');
  res.json({ balance: user.balance });
});

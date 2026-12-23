const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');
const User = require('../models/userModel');

/** Requires a valid token that belongs to an existing user who is not blocked. */
exports.authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Please log in to continue.' });
  }

  let payload;
  try {
    payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ success: false, message: 'Your session has expired. Please log in again.' });
  }

  const user = await User.findById(payload.id).select('role isBlocked');
  if (!user) {
    return res.status(401).json({ success: false, message: 'This account no longer exists.' });
  }
  if (user.isBlocked) {
    return res.status(403).json({ success: false, message: 'Your account is blocked.' });
  }

  // The role comes from the database, never from the token.
  req.user = { id: user.id, role: user.role };
  next();
});

/** Allows only the given roles. Use after `authenticate`. */
exports.authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: `Only a ${roles.join(' or ')} can do this.` });
  }
  next();
};

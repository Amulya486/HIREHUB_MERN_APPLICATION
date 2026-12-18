const { matchedData } = require('express-validator');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = matchedData(req);

  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, 'An account with this email already exists');

  const user = await User.create({ name, email, password, role });
  res.status(201).json({ success: true, token: generateToken(user), user });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = matchedData(req);

  // The password is hidden by default, so ask for it explicitly.
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) throw new ApiError(403, 'Your account has been blocked by the admin');

  res.json({ success: true, token: generateToken(user), user });
});

// GET /api/auth/me
const getMe = (req, res) => {
  res.json({ success: true, user: req.user });
};

module.exports = { register, login, getMe };

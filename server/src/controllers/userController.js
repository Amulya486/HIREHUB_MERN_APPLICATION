const { matchedData } = require('express-validator');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { resumeUrlFor, deleteResumeFile } = require('../middleware/upload');

// PUT /api/users/profile  (name, phone, skills, experience)
const updateProfile = asyncHandler(async (req, res) => {
  const changes = matchedData(req, { locations: ['body'] });
  Object.assign(req.user, changes);
  await req.user.save();
  res.json({ success: true, user: req.user });
});

// POST /api/users/resume  (form-data field "resume", PDF only) - job seekers
const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please choose a PDF file to upload');

  const oldResume = req.user.resumeUrl;
  req.user.resumeUrl = resumeUrlFor(req.file);
  await req.user.save();

  // Delete the old file, unless an earlier application still points to it.
  if (oldResume && !(await Application.exists({ resumeUrl: oldResume }))) {
    deleteResumeFile(oldResume);
  }

  res.json({ success: true, user: req.user });
});

module.exports = { updateProfile, uploadResume };

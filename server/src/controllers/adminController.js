const User = require('../models/User');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Report = require('../models/Report');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { APPLICATION_STATUSES } = require('../config/constants');

// GET /api/admin/stats - numbers for the admin dashboard
const getStats = asyncHandler(async (req, res) => {
  const [seekers, recruiters, totalJobs, openJobs, totalApplications, openReports, statusCounts] = await Promise.all([
    User.countDocuments({ role: 'seeker' }),
    User.countDocuments({ role: 'recruiter' }),
    Job.countDocuments(),
    Job.countDocuments({ status: 'Open' }),
    Application.countDocuments(),
    Report.countDocuments({ status: 'Open' }),
    Promise.all(APPLICATION_STATUSES.map((status) => Application.countDocuments({ status }))),
  ]);

  const applicationsByStatus = Object.fromEntries(APPLICATION_STATUSES.map((s, i) => [s, statusCounts[i]]));

  res.json({
    success: true,
    data: { seekers, recruiters, totalJobs, openJobs, totalApplications, openReports, applicationsByStatus },
  });
});

// GET /api/admin/users?role=
const getUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (['seeker', 'recruiter', 'admin'].includes(req.query.role)) filter.role = req.query.role;

  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, data: users });
});

// PATCH /api/admin/users/:id/block - blocks or unblocks a user
const toggleBlockUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(400, 'Admin accounts cannot be blocked');

  user.isActive = !user.isActive;
  await user.save();
  res.json({ success: true, data: user });
});

// GET /api/admin/jobs - all jobs, including closed ones
const getAllJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find()
    .populate('company', 'name')
    .populate('recruiter', 'name email')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: jobs });
});

// GET /api/admin/reports
const getReports = asyncHandler(async (req, res) => {
  const reports = await Report.find()
    .populate('job', 'title')
    .populate('reportedBy', 'name email')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: reports });
});

// PATCH /api/admin/reports/:id - mark a report as Resolved or Dismissed
const updateReport = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found');

  report.status = req.body.status;
  await report.save();
  res.json({ success: true, data: report });
});

module.exports = { getStats, getUsers, toggleBlockUser, getAllJobs, getReports, updateReport };

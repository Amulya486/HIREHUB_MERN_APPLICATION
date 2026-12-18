const Job = require('../models/Job');
const Report = require('../models/Report');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// POST /api/jobs/:id/report - job seeker reports a suspicious job post
const reportJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'Job not found');

  const alreadyReported = await Report.exists({ job: job._id, reportedBy: req.user._id });
  if (alreadyReported) throw new ApiError(409, 'You have already reported this job');

  const report = await Report.create({ job: job._id, reportedBy: req.user._id, reason: req.body.reason });
  res.status(201).json({ success: true, data: report });
});

module.exports = { reportJob };

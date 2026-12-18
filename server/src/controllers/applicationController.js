const Job = require('../models/Job');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { resumeUrlFor } = require('../middleware/upload');
const { findOwnJob } = require('./jobController');

// POST /api/jobs/:id/apply - job seeker
// Uses the uploaded PDF if one is sent, otherwise the resume saved in the profile.
const applyToJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'Job not found');
  if (job.status !== 'Open') throw new ApiError(400, 'This job is closed and not accepting applications');

  const alreadyApplied = await Application.exists({ job: job._id, applicant: req.user._id });
  if (alreadyApplied) throw new ApiError(409, 'You have already applied for this job');

  const resumeUrl = req.file ? resumeUrlFor(req.file) : req.user.resumeUrl;
  if (!resumeUrl) throw new ApiError(400, 'Please upload your resume before applying');

  const application = await Application.create({
    job: job._id,
    applicant: req.user._id,
    resumeUrl,
    coverLetter: req.body.coverLetter || '',
  });

  res.status(201).json({ success: true, data: application });
});

// GET /api/applications/mine - job seeker's applications with job and company details
const getMyApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ applicant: req.user._id })
    .populate({ path: 'job', select: 'title location jobType status', populate: { path: 'company', select: 'name' } })
    .sort({ createdAt: -1 });

  res.json({ success: true, data: applications });
});

// GET /api/jobs/:id/applications - recruiter who owns the job
const getJobApplications = asyncHandler(async (req, res) => {
  const job = await findOwnJob(req.params.id, req.user);
  const applications = await Application.find({ job: job._id })
    .populate('applicant', 'name email phone skills experience')
    .sort({ createdAt: -1 });

  res.json({ success: true, job: { _id: job._id, title: job.title }, data: applications });
});

// PATCH /api/applications/:id/status - recruiter who owns the job
const updateApplicationStatus = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id);
  if (!application) throw new ApiError(404, 'Application not found');

  await findOwnJob(application.job, req.user); // throws 403 if not the owner

  application.status = req.body.status;
  await application.save();
  res.json({ success: true, data: application });
});

module.exports = { applyToJob, getMyApplications, getJobApplications, updateApplicationStatus };

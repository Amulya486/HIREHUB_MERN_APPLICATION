const { matchedData } = require('express-validator');
const Job = require('../models/Job');
const Company = require('../models/Company');
const Application = require('../models/Application');
const SavedJob = require('../models/SavedJob');
const Report = require('../models/Report');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Escape special characters so search text is matched as plain text.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function checkSalaryRange(job) {
  if (job.salaryMax > 0 && job.salaryMin > job.salaryMax) {
    throw new ApiError(400, 'Minimum salary cannot be more than maximum salary');
  }
}

// Finds a job and checks that the logged-in recruiter owns it (admins are also allowed).
async function findOwnJob(jobId, user) {
  const job = await Job.findById(jobId);
  if (!job) throw new ApiError(404, 'Job not found');
  if (user.role !== 'admin' && !job.recruiter.equals(user._id)) {
    throw new ApiError(403, 'You can only manage your own job posts');
  }
  return job;
}

// GET /api/jobs?keyword=&location=&jobType=&minSalary=&experience=&page=&limit=
// Public: lists open jobs with search and filters.
const searchJobs = asyncHandler(async (req, res) => {
  const { keyword, location, jobType, minSalary, experience, page = 1, limit = 10 } = matchedData(req, {
    locations: ['query'],
  });

  const filter = { status: 'Open' };
  if (keyword && keyword.trim()) {
    const pattern = new RegExp(escapeRegex(keyword.trim()), 'i');
    filter.$or = [{ title: pattern }, { skills: pattern }];
  }
  if (location && location.trim()) filter.location = new RegExp(escapeRegex(location.trim()), 'i');
  if (jobType) filter.jobType = jobType;
  if (minSalary !== undefined) filter.salaryMax = { $gte: minSalary }; // jobs that can pay at least this much
  if (experience !== undefined) filter.experience = { $lte: experience }; // jobs I have enough experience for

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate('company', 'name location')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Job.countDocuments(filter),
  ]);

  res.json({ success: true, data: jobs, page, totalPages: Math.max(1, Math.ceil(total / limit)), total });
});

// GET /api/jobs/:id - public
const getJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).populate('company');
  if (!job) throw new ApiError(404, 'Job not found');
  res.json({ success: true, data: job });
});

// GET /api/jobs/mine - recruiter's own jobs with the number of applicants
const getMyJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ recruiter: req.user._id }).sort({ createdAt: -1 }).lean();

  const counts = await Promise.all(jobs.map((job) => Application.countDocuments({ job: job._id })));
  const data = jobs.map((job, i) => ({ ...job, applicantCount: counts[i] }));

  res.json({ success: true, data });
});

// POST /api/jobs - recruiter
const createJob = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ recruiter: req.user._id });
  if (!company) throw new ApiError(400, 'Please create your company profile before posting a job');

  const job = new Job({ ...matchedData(req, { locations: ['body'] }), company: company._id, recruiter: req.user._id });
  checkSalaryRange(job);
  await job.save();

  res.status(201).json({ success: true, data: job });
});

// PUT /api/jobs/:id - recruiter who owns the job
const updateJob = asyncHandler(async (req, res) => {
  const job = await findOwnJob(req.params.id, req.user);
  Object.assign(job, matchedData(req, { locations: ['body'] }));
  checkSalaryRange(job);
  await job.save();
  res.json({ success: true, data: job });
});

// DELETE /api/jobs/:id - recruiter who owns the job, or admin
const deleteJob = asyncHandler(async (req, res) => {
  const job = await findOwnJob(req.params.id, req.user);

  // Remove everything linked to this job as well.
  await Promise.all([
    Application.deleteMany({ job: job._id }),
    SavedJob.deleteMany({ job: job._id }),
    Report.deleteMany({ job: job._id }),
    job.deleteOne(),
  ]);

  res.json({ success: true, message: 'Job deleted' });
});

module.exports = { searchJobs, getJob, getMyJobs, createJob, updateJob, deleteJob, findOwnJob };

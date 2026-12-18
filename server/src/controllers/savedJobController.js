const Job = require('../models/Job');
const SavedJob = require('../models/SavedJob');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/saved-jobs
const getSavedJobs = asyncHandler(async (req, res) => {
  const saved = await SavedJob.find({ user: req.user._id })
    .populate({ path: 'job', populate: { path: 'company', select: 'name' } })
    .sort({ createdAt: -1 });

  // Skip entries whose job was deleted.
  res.json({ success: true, data: saved.filter((s) => s.job) });
});

// POST /api/saved-jobs/:jobId - saving twice simply keeps one copy
const saveJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId);
  if (!job) throw new ApiError(404, 'Job not found');

  const saved = await SavedJob.findOneAndUpdate(
    { user: req.user._id, job: job._id },
    { user: req.user._id, job: job._id },
    { upsert: true, new: true }
  );
  res.status(201).json({ success: true, data: saved });
});

// DELETE /api/saved-jobs/:jobId
const unsaveJob = asyncHandler(async (req, res) => {
  await SavedJob.deleteOne({ user: req.user._id, job: req.params.jobId });
  res.json({ success: true, message: 'Removed from saved jobs' });
});

module.exports = { getSavedJobs, saveJob, unsaveJob };

const express = require('express');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { uploadResume } = require('../middleware/upload');
const { createJobRules, updateJobRules, searchRules } = require('../validators/jobValidators');
const { idRule, applyRules, reportRules } = require('../validators/commonValidators');
const { searchJobs, getJob, getMyJobs, createJob, updateJob, deleteJob } = require('../controllers/jobController');
const { applyToJob, getJobApplications } = require('../controllers/applicationController');
const { reportJob } = require('../controllers/reportController');

const router = express.Router();

// Public
router.get('/', searchRules, validate, searchJobs);

// Recruiter ("/mine" must come before "/:id")
router.get('/mine', protect, authorize('recruiter'), getMyJobs);
router.post('/', protect, authorize('recruiter'), createJobRules, validate, createJob);
router.put('/:id', protect, authorize('recruiter'), idRule(), updateJobRules, validate, updateJob);
router.delete('/:id', protect, authorize('recruiter', 'admin'), idRule(), validate, deleteJob);
router.get('/:id/applications', protect, authorize('recruiter'), idRule(), validate, getJobApplications);

// Job seeker
router.post(
  '/:id/apply',
  protect,
  authorize('seeker'),
  uploadResume.single('resume'), // optional: a new resume just for this job
  idRule(),
  applyRules,
  validate,
  applyToJob
);
router.post('/:id/report', protect, authorize('seeker'), idRule(), reportRules, validate, reportJob);

// Public (kept last so it does not catch the routes above)
router.get('/:id', idRule(), validate, getJob);

module.exports = router;

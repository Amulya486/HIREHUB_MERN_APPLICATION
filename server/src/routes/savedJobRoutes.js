const express = require('express');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { idRule } = require('../validators/commonValidators');
const { getSavedJobs, saveJob, unsaveJob } = require('../controllers/savedJobController');

const router = express.Router();

router.use(protect, authorize('seeker'));

router.get('/', getSavedJobs);
router.post('/:jobId', idRule('jobId'), validate, saveJob);
router.delete('/:jobId', idRule('jobId'), validate, unsaveJob);

module.exports = router;

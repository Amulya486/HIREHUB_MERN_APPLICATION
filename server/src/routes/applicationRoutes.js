const express = require('express');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { idRule, statusRules } = require('../validators/commonValidators');
const { getMyApplications, updateApplicationStatus } = require('../controllers/applicationController');

const router = express.Router();

router.get('/mine', protect, authorize('seeker'), getMyApplications);
router.patch('/:id/status', protect, authorize('recruiter'), idRule(), statusRules, validate, updateApplicationStatus);

module.exports = router;

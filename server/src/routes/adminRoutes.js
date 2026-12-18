const express = require('express');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { idRule, reportStatusRules } = require('../validators/commonValidators');
const {
  getStats,
  getUsers,
  toggleBlockUser,
  getAllJobs,
  getReports,
  updateReport,
} = require('../controllers/adminController');

const router = express.Router();

router.use(protect, authorize('admin')); // admin only

router.get('/stats', getStats);
router.get('/users', getUsers);
router.patch('/users/:id/block', idRule(), validate, toggleBlockUser);
router.get('/jobs', getAllJobs);
router.get('/reports', getReports);
router.patch('/reports/:id', idRule(), reportStatusRules, validate, updateReport);

module.exports = router;

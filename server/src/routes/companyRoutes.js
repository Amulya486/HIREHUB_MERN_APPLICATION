const express = require('express');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { companyRules } = require('../validators/commonValidators');
const { getMyCompany, saveMyCompany } = require('../controllers/companyController');

const router = express.Router();

router.use(protect, authorize('recruiter'));

router.get('/mine', getMyCompany);
router.put('/mine', companyRules, validate, saveMyCompany);

module.exports = router;

const express = require('express');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { uploadResume: resumeUpload } = require('../middleware/upload');
const { profileRules } = require('../validators/authValidators');
const { updateProfile, uploadResume } = require('../controllers/userController');

const router = express.Router();

router.use(protect); // every route below needs login

router.put('/profile', profileRules, validate, updateProfile);
router.post('/resume', authorize('seeker'), resumeUpload.single('resume'), uploadResume);

module.exports = router;

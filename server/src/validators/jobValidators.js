const { body, query } = require('express-validator');
const { JOB_TYPES, JOB_STATUSES } = require('../config/constants');

// isUpdate = true makes every field optional (only sent fields are checked).
function jobRules(isUpdate) {
  const field = (name) => (isUpdate ? body(name).optional() : body(name));

  return [
    field('title').isString().trim().isLength({ min: 3, max: 100 }).withMessage('Title must be 3-100 characters'),
    field('description')
      .isString().trim()
      .isLength({ min: 20, max: 3000 }).withMessage('Description must be 20-3000 characters'),
    field('location').isString().trim().isLength({ min: 2, max: 60 }).withMessage('Location is required'),
    body('skills').optional().isArray({ max: 15 }).withMessage('Skills must be a list (max 15)'),
    body('skills.*').optional().isString().trim().isLength({ min: 1, max: 30 }).withMessage('Each skill must be 1-30 characters'),
    body('jobType').optional().isIn(JOB_TYPES).withMessage(`Job type must be one of: ${JOB_TYPES.join(', ')}`),
    body('status').optional().isIn(JOB_STATUSES).withMessage('Status must be Open or Closed'),
    body('salaryMin').optional().isInt({ min: 0 }).withMessage('Minimum salary must be 0 or more').toInt(),
    body('salaryMax').optional().isInt({ min: 0 }).withMessage('Maximum salary must be 0 or more').toInt(),
    body('experience').optional().isInt({ min: 0, max: 50 }).withMessage('Experience must be 0-50 years').toInt(),
  ];
}

const searchRules = [
  query('keyword').optional().isString().isLength({ max: 50 }).withMessage('Keyword is too long'),
  query('location').optional().isString().isLength({ max: 50 }).withMessage('Location is too long'),
  query('jobType').optional().isIn(JOB_TYPES).withMessage('Unknown job type'),
  query('minSalary').optional().isInt({ min: 0 }).withMessage('minSalary must be a number').toInt(),
  query('experience').optional().isInt({ min: 0, max: 50 }).withMessage('experience must be 0-50').toInt(),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be 1 or more').toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be 1-50').toInt(),
];

module.exports = { createJobRules: jobRules(false), updateJobRules: jobRules(true), searchRules };

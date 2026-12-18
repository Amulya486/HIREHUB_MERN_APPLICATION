const { body, param } = require('express-validator');
const { APPLICATION_STATUSES } = require('../config/constants');

// Checks that :id (or another param) is a valid MongoDB id.
const idRule = (name = 'id') => [param(name).isMongoId().withMessage(`Invalid ${name}`)];

const companyRules = [
  body('name').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Company name must be 2-80 characters'),
  body('website').optional({ values: 'falsy' }).isURL().withMessage('Enter a valid website URL'),
  body('location').optional().isString().trim().isLength({ max: 60 }).withMessage('Location is too long'),
  body('description').optional().isString().trim().isLength({ max: 1000 }).withMessage('Description is too long'),
];

const applyRules = [
  body('coverLetter').optional().isString().trim().isLength({ max: 1000 }).withMessage('Cover letter can be at most 1000 characters'),
];

const statusRules = [
  body('status').isIn(APPLICATION_STATUSES).withMessage(`Status must be one of: ${APPLICATION_STATUSES.join(', ')}`),
];

const reportRules = [
  body('reason').isString().trim().isLength({ min: 5, max: 300 }).withMessage('Reason must be 5-300 characters'),
];

const reportStatusRules = [
  body('status').isIn(['Resolved', 'Dismissed']).withMessage('Status must be Resolved or Dismissed'),
];

module.exports = { idRule, companyRules, applyRules, statusRules, reportRules, reportStatusRules };

const { body } = require('express-validator');

const registerRules = [
  body('name').isString().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  body('email').trim().toLowerCase().isEmail().withMessage('Enter a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  // Admin accounts cannot be created from the register page.
  body('role').isIn(['seeker', 'recruiter']).withMessage('Role must be seeker or recruiter'),
];

const loginRules = [
  body('email').trim().toLowerCase().isEmail().withMessage('Enter a valid email'),
  body('password').notEmpty().withMessage('Password is required'),
];

const profileRules = [
  body('name').optional().isString().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  body('phone')
    .optional({ values: 'falsy' })
    .matches(/^[0-9+\-\s]{7,15}$/).withMessage('Enter a valid phone number'),
  body('skills').optional().isArray({ max: 20 }).withMessage('Skills must be a list (max 20)'),
  body('skills.*').optional().isString().trim().isLength({ min: 1, max: 30 }).withMessage('Each skill must be 1-30 characters'),
  body('experience').optional().isInt({ min: 0, max: 50 }).withMessage('Experience must be 0-50 years').toInt(),
];

module.exports = { registerRules, loginRules, profileRules };

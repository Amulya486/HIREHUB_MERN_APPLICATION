const { validationResult } = require('express-validator');
const { deleteResumeFile } = require('./upload');

// Runs after the validation rules. If any rule failed, send 400 with the list of errors.
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  // If a file was uploaded with invalid data, remove it so it does not stay on disk.
  if (req.file) deleteResumeFile(req.file.filename);

  return res.status(400).json({
    success: false,
    message: 'Validation failed',
    errors: result.array().map((err) => ({ field: err.path, message: err.msg })),
  });
}

module.exports = validate;

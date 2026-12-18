const mongoose = require('mongoose');
const { APPLICATION_STATUSES } = require('../config/constants');

const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resumeUrl: { type: String, required: true },
    coverLetter: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: APPLICATION_STATUSES, default: 'Applied' },
  },
  { timestamps: true }
);

// A job seeker can apply to the same job only once.
applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);

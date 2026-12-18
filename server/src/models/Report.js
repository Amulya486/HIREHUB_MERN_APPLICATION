const mongoose = require('mongoose');
const { REPORT_STATUSES } = require('../config/constants');

// A job seeker can report a job post (e.g. fake or misleading). Admin reviews reports.
const reportSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true, trim: true, maxlength: 300 },
    status: { type: String, enum: REPORT_STATUSES, default: 'Open' },
  },
  { timestamps: true }
);

reportSchema.index({ job: 1, reportedBy: 1 }, { unique: true });

module.exports = mongoose.model('Report', reportSchema);

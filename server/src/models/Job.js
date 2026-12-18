const mongoose = require('mongoose');
const { JOB_TYPES, JOB_STATUSES } = require('../config/constants');

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    skills: { type: [String], default: [] },
    location: { type: String, required: true, trim: true, maxlength: 60 },
    jobType: { type: String, enum: JOB_TYPES, default: 'Full-time' },
    salaryMin: { type: Number, min: 0, default: 0 }, // yearly, in rupees
    salaryMax: { type: Number, min: 0, default: 0 },
    experience: { type: Number, min: 0, max: 50, default: 0 }, // minimum years required
    status: { type: String, enum: JOB_STATUSES, default: 'Open' },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Job', jobSchema);

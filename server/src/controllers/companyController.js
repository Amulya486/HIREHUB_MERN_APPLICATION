const { matchedData } = require('express-validator');
const Company = require('../models/Company');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/companies/mine - returns null if the recruiter has not created one yet
const getMyCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ recruiter: req.user._id });
  res.json({ success: true, data: company });
});

// PUT /api/companies/mine - creates the company the first time, updates it after that
const saveMyCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOneAndUpdate(
    { recruiter: req.user._id },
    { ...matchedData(req, { locations: ['body'] }), recruiter: req.user._id },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, data: company });
});

module.exports = { getMyCompany, saveMyCompany };

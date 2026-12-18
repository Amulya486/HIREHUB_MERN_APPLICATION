const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

const RESUME_DIR = path.join(__dirname, '..', '..', 'uploads', 'resumes');
fs.mkdirSync(RESUME_DIR, { recursive: true }); // create the folder if it does not exist

const storage = multer.diskStorage({
  destination: RESUME_DIR,
  // Random file name so names never clash and are hard to guess
  filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.pdf`),
});

// Only PDF files up to 2 MB are accepted.
const uploadResume = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') return cb(null, true);
    return cb(new ApiError(400, 'Resume must be a PDF file'));
  },
});

// Turns a saved file into the URL the frontend can open.
const resumeUrlFor = (file) => `/uploads/resumes/${file.filename}`;

// Deletes a resume file from disk (used when a resume is replaced).
function deleteResumeFile(resumeUrl) {
  if (!resumeUrl) return;
  fs.unlink(path.join(RESUME_DIR, path.basename(resumeUrl)), () => {}); // ignore errors
}

module.exports = { uploadResume, resumeUrlFor, deleteResumeFile };

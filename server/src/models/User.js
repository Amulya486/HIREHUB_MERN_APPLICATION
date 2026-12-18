const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../config/constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false }, // never returned by default
    role: { type: String, enum: ROLES, default: 'seeker' },
    phone: { type: String, trim: true, default: '' },
    // Job seeker profile
    skills: { type: [String], default: [] },
    experience: { type: Number, min: 0, max: 50, default: 0 }, // years
    resumeUrl: { type: String, default: '' },
    // Admin can block a user by setting this to false
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Hash the password before saving, only when it was changed.
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.matchPassword = function matchPassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

// Remove the password from JSON responses (for example right after register).
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);

const mongoose = require('mongoose')

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    // Local accounts have a password hash; Google-only accounts do not.
    passwordHash: { type: String, select: false, default: undefined },
    googleId: { type: String, unique: true, sparse: true, default: undefined },
    authProvider: { type: String, enum: ['local', 'google', 'both'], default: 'local' },
    emailVerifiedAt: { type: Date, default: null },
  },
  { timestamps: true },
)

module.exports = mongoose.models.User || mongoose.model('User', userSchema)

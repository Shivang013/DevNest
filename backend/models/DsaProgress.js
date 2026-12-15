const mongoose = require('mongoose')

const dsaProgressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    progress: { type: mongoose.Schema.Types.Mixed, required: true, default: {} },
  },
  { timestamps: true },
)

module.exports = mongoose.models.DsaProgress
  || mongoose.model('DsaProgress', dsaProgressSchema)

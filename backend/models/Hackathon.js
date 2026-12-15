const mongoose = require('mongoose')

const hackathonSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    registrationUrl: { type: String, trim: true, maxlength: 500, default: '' },
    prizeWon: { type: Boolean, default: false },
    award: { type: String, trim: true, maxlength: 120, default: '' },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  { timestamps: true },
)

module.exports = mongoose.models.Hackathon
  || mongoose.model('Hackathon', hackathonSchema)

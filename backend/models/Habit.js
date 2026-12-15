const mongoose = require('mongoose')

const habitSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    frequency: { type: String, enum: ['daily', 'weekly', 'monthly'], required: true },
    completions: { type: [String], default: [] },
  },
  { timestamps: true },
)

module.exports = mongoose.models.Habit || mongoose.model('Habit', habitSchema)

const mongoose = require('mongoose')

const skillSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, trim: true, maxlength: 80, default: '' },
    level: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
    status: { type: String, enum: ['planned', 'learning', 'practicing', 'mastered'], default: 'learning' },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
    resourceUrl: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
)

module.exports = mongoose.models.Skill || mongoose.model('Skill', skillSchema)

const mongoose = require('mongoose')

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    type: {
      type: String,
      enum: ['article', 'video', 'course', 'documentation', 'notes', 'other'],
      required: true,
      default: 'other',
    },
    url: { type: String, trim: true, maxlength: 500, default: '' },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  { timestamps: true },
)

const coreSubjectSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    nameKey: { type: String, required: true },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    isDefault: { type: Boolean, default: false },
    resources: { type: [resourceSchema], default: [] },
  },
  { timestamps: true },
)

coreSubjectSchema.index({ userId: 1, nameKey: 1 }, { unique: true })

module.exports = mongoose.models.CoreSubject
  || mongoose.model('CoreSubject', coreSubjectSchema)

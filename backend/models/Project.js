const mongoose = require('mongoose')

const projectSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    stage: {
      type: String,
      enum: ['planned', 'in-progress', 'completed'],
      required: true,
      default: 'planned',
    },
    notes: { type: String, trim: true, maxlength: 3000, default: '' },
    githubUrl: { type: String, trim: true, maxlength: 500, default: '' },
    deploymentUrl: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
)

module.exports = mongoose.models.Project || mongoose.model('Project', projectSchema)

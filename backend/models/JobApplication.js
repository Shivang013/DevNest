const mongoose = require('mongoose')

const jobApplicationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, required: true, trim: true, maxlength: 120 },
    status: {
      type: String,
      enum: ['applied', 'interviewing', 'offer', 'rejected'],
      required: true,
      default: 'applied',
    },
    deadline: { type: String, default: '' },
    interviewDate: { type: String, default: '' },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  { timestamps: true },
)

module.exports = mongoose.models.JobApplication
  || mongoose.model('JobApplication', jobApplicationSchema)

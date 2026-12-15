const mongoose = require('mongoose')

const taskSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    dueDate: { type: String, default: '' },
    priority: { type: String, enum: ['low', 'medium', 'high'], required: true, default: 'medium' },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true },
)

module.exports = mongoose.models.Task || mongoose.model('Task', taskSchema)

const mongoose = require('mongoose');

const TaskUpdateSchema = new mongoose.Schema({
  task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
  updateType: {
    type: String,
    enum: ['status', 'progress', 'remark', 'priority', 'assignee'],
    required: true
  },
  oldValue: mongoose.Schema.Types.Mixed,
  newValue: mongoose.Schema.Types.Mixed,
  remark: String,
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('TaskUpdate', TaskUpdateSchema);
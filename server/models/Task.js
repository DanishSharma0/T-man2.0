const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },

  // status enums for progress tracking
  status: {
    type: String,
    enum: ['Not Started', 'In Progress', 'Completed', 'Pending'],
    default: 'Not Started'
  },

  // priority levels to be color coded in UI
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium'
  },

  // percentage progress set by assignee
  progress: { type: Number, min: 0, max: 100, default: 0 },

  // optional short work report or remark
  remark: { type: String, default: '' },

  // subtasks embedded
  subtasks: [
    {
      title: { type: String, required: true },
      status: {
        type: String,
        enum: ['Not Started', 'In Progress', 'Completed'],
        default: 'Not Started'
      },
      progress: { type: Number, min: 0, max: 100, default: 0 },
      createdAt: { type: Date, default: Date.now },
      updatedAt: { type: Date, default: Date.now }
    }
  ],

  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },  // Manager who created task
  hasBeenAssigned: { type: Boolean, default: false },  // Enforce one-time assignment rule
  completedAt: { type: Date },  // Timestamp when task moved to Completed

  dueDate: { type: Date },

  // file attachments stored in uploads folder (url is public path)
  attachments: [
    {
      url: String,
      filename: String,
      uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      uploadedAt: { type: Date, default: Date.now }
    }
  ],

  // simple comments thread (assignee or manager can add)
  comments: [
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      text: String,
      createdAt: { type: Date, default: Date.now }
    }
  ],

  // timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Task', TaskSchema);

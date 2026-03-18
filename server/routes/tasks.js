const express = require('express');
const multer = require('multer');
const router = express.Router();
const auth = require('../middleware/auth');

const upload = multer({ dest: 'uploads/' });

const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const TaskUpdate = require('../models/TaskUpdate');
const ActivityLog = require('../models/ActivityLog');
const { Parser } = require('json2csv');

// list tasks - manager sees all, assignee sees only their tasks
router.get('/', auth, async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'assignee') {
      query.assignee = req.user.id;
    }
    const tasks = await Task.find(query)
      .populate('project', 'name')
      .populate('assignee', 'name email');
    res.json(tasks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// export tasks as CSV
router.get('/export', auth, async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'assignee') {
      query.assignee = req.user.id;
    }
    const tasks = await Task.find(query)
      .populate('assignee', 'name email')
      .populate('project', 'name')
      .lean();

    const fields = [
      'title',
      'status',
      'priority',
      'progress',
      'assignee.name',
      'project.name',
      'dueDate',
      'createdAt'
    ];
    const parser = new Parser({ fields });
    const csv = parser.parse(tasks);
    res.header('Content-Type', 'text/csv');
    res.attachment('tasks.csv').send(csv);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Export failed' });
  }
});

// create a task: managers may assign to anyone, assignees can only create their own tasks
router.post('/', auth, async (req, res) => {
  const { title, description, projectId, assigneeId, priority, dueDate } = req.body;
  if (req.user.role === 'manager' || req.user.role === 'admin') {
    // managers may set assignee and priority
    // validate required fields
    if (!title || title.trim() === '') {
      return res.status(400).json({ message: 'Task title is required' });
    }
    if (title.trim().length < 3) {
      return res.status(400).json({ message: 'Task title must be at least 3 characters' });
    }
    if (title.length > 100) {
      return res.status(400).json({ message: 'Task title must be less than 100 characters' });
    }
    if (!projectId || projectId.trim() === '') {
      return res.status(400).json({ message: 'Project is required' });
    }
    if (description && description.length > 500) {
      return res.status(400).json({ message: 'Description must be less than 500 characters' });
    }
    if (priority && !['Low', 'Medium', 'High'].includes(priority)) {
      return res.status(400).json({ message: 'Invalid priority level' });
    }
    if (dueDate) {
      const selectedDate = new Date(dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) {
        return res.status(400).json({ message: 'Due date cannot be in the past' });
      }
    }

    try {
      const task = await Task.create({
        title,
        description,
        project: projectId,
        assignee: assigneeId,
        createdBy: req.user.id,
        priority,
        dueDate,
        hasBeenAssigned: !!assigneeId  // Mark as assigned if assignee provided at creation
      });
      
      // log activity
      await ActivityLog.create({
        user: req.user.id,
        action: 'create_task',
        resourceType: 'Task',
        resourceId: task._id,
        details: { title: task.title, assignee: assigneeId },
        timestamp: new Date()
      });

      // notify via socket
      const io = req.app.get('io');
      if (io) io.emit('taskCreated', { taskId: task._id, title: task.title, assignee: task.assignee });
      res.status(201).json(task);
    } catch (err) {
      console.error(err);
      res.status(400).json({ message: 'Failed to create task - invalid data' });
    }
  } else if (req.user.role === 'assignee') {
    // assignee automatically assigned to self, cannot create tasks in professional workflow
    return res.status(403).json({ message: 'Assignees cannot create tasks' });
  } else {
    return res.status(403).json({ message: 'Forbidden' });
  }
});

// assignee updates status/progress/remark
router.patch('/:id', auth, async (req, res) => {
  const { id } = req.params;
  const updates = {};
  // base allowed for any user
  const allowed = ['status', 'progress', 'remark'];
  // managers can change priority/dueDate/project but NOT assignee (one-time assignment rule)
  if (req.user.role === 'manager' || req.user.role === 'admin') {
    allowed.push('priority', 'dueDate', 'project');
  }

  allowed.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  try {
    const task = await Task.findById(id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    // ensure assignee can only modify own task
    if (req.user.role === 'assignee' && task.assignee.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    // if assignee attempted to be changed on an already-assigned task, block it
    if (req.body.assignee && task.hasBeenAssigned && task.assignee.toString() !== req.body.assignee) {
      return res.status(403).json({ message: 'Task already assigned; reassignment not allowed' });
    }

    // record updates for history
    // if status updated to Completed, ensure progress=100 and set completedAt
    if (updates.status === 'Completed') {
      updates.progress = 100;
      task.completedAt = new Date();
    }
    // if progress 100 and status not Completed, set status
    if (updates.progress === 100 && updates.status !== 'Completed') {
      updates.status = 'Completed';
      task.completedAt = new Date();
    }

    for (const field of Object.keys(updates)) {
      const oldValue = task[field];
      task[field] = updates[field];

      await TaskUpdate.create({
        task: task._id,
        updateType: field,
        oldValue,
        newValue: updates[field],
        updatedBy: req.user.id
      });
    }

    task.updatedAt = Date.now();
    await task.save();

    // optionally recompute overall progress for assignee here

    // log activity
    await ActivityLog.create({
      user: req.user.id,
      action: 'update_task',
      resourceType: 'Task',
      resourceId: task._id,
      details: { changes: updates },
      timestamp: new Date()
    });

    // emit realtime event on global io
    const io = req.app.get('io');
    if (io) {
      io.emit('taskUpdated', { task });
    }

    res.json(task);
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: 'Unable to update' });
  }
});

// upload file attachment for a task
router.post('/:id/attachments', auth, upload.single('file'), async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    // simple permission: manager or assigned user
    if (req.user.role === 'assignee' && task.assignee.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const url = `/uploads/${req.file.filename}`; // static route set in server.js
    task.attachments.push({
      url,
      filename: req.file.originalname,
      uploadedBy: req.user.id
    });
    await task.save();

    // log
    ActivityLog.create({
      user: req.user.id,
      action: 'add_attachment',
      resourceType: 'Task',
      resourceId: task._id,
      details: { filename: req.file.originalname }
    }).catch(console.error);

    res.json(task.attachments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Upload failed' });
  }
});

// add comment to task
router.post('/:id/comments', auth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ message: 'Comment text required' });
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    task.comments.push({ user: req.user.id, text });
    await task.save();

    ActivityLog.create({
      user: req.user.id,
      action: 'add_comment',
      resourceType: 'Task',
      resourceId: task._id,
      details: { text: text.slice(0, 100) }
    }).catch(console.error);

    res.json(task.comments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Unable to add comment' });
  }
});

// fetch attachments
router.get('/:id/attachments', auth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).select('attachments');
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json(task.attachments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// fetch comments
router.get('/:id/comments', auth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).populate('comments.user', 'name email');
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json(task.comments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// all custom routes defined above
module.exports = router;
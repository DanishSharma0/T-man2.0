const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const TaskUpdate = require('../models/TaskUpdate');
const ActivityLog = require('../models/ActivityLog');

// list tasks - manager sees all, assignee sees only their tasks
router.get('/', auth, async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'assignee') {
      query.assignee = req.user.id;
    }
    
    // Optimize: Add indexes hint and select only needed fields
    const tasks = await Task.find(query)
      .select('title description status priority progress project assignee createdAt updatedAt dueDate remark')
      .populate('project', 'name')
      .populate('assignee', 'name email')
      .lean() // Convert to plain objects for faster serialization
      .hint({ assignee: 1, updatedAt: -1 }); // Use index for faster queries
    
    res.json(tasks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// create a task: managers may assign to anyone, assignees can only create their own tasks
router.post('/', auth, async (req, res) => {
  const { title, description, projectId, assigneeId, priority, dueDate } = req.body;
  if (req.user.role === 'manager' || req.user.role === 'admin') {
    // managers may set assignee and priority
    try {
      const task = await Task.create({
        title,
        description,
        project: projectId,
        assignee: assigneeId,
        createdBy: req.user.id,
        priority,
        dueDate,
        hasBeenAssigned: !!assigneeId
      });
      
      // log activity asynchronously (non-blocking)
      ActivityLog.create({
        user: req.user.id,
        action: 'create_task',
        resourceType: 'Task',
        resourceId: task._id,
        details: { title: task.title, assignee: assigneeId },
        timestamp: new Date()
      }).catch(console.error); // Fire-and-forget

      // notify via socket
      const io = req.app.get('io');
      if (io) io.emit('taskCreated', { taskId: task._id, title: task.title, assignee: task.assignee });
      res.status(201).json(task);
    } catch (err) {
      console.error(err);
      res.status(400).json({ message: 'Invalid data' });
    }
  } else if (req.user.role === 'assignee') {
    return res.status(403).json({ message: 'Assignees cannot create tasks' });
  } else {
    return res.status(403).json({ message: 'Forbidden' });
  }
});

// assignee updates status/progress/remark
router.patch('/:id', auth, async (req, res) => {
  const { id } = req.params;
  const updates = {};
  const allowed = ['status', 'progress', 'remark'];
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
    if (updates.status === 'Completed') {
      updates.progress = 100;
      task.completedAt = new Date();
    }
    if (updates.progress === 100 && updates.status !== 'Completed') {
      updates.status = 'Completed';
      task.completedAt = new Date();
    }

    // Batch update TaskUpdate records (non-blocking)
    const updateRecords = Object.keys(updates).map(field => ({
      task: task._id,
      updateType: field,
      oldValue: task[field],
      newValue: updates[field],
      updatedBy: req.user.id
    }));

    TaskUpdate.insertMany(updateRecords).catch(console.error);

    Object.assign(task, updates);
    task.updatedAt = Date.now();
    await task.save();

    // log activity asynchronously
    ActivityLog.create({
      user: req.user.id,
      action: 'update_task',
      resourceType: 'Task',
      resourceId: task._id,
      details: { changes: updates },
      timestamp: new Date()
    }).catch(console.error);

    // emit realtime event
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

module.exports = router;

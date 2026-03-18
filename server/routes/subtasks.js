const express = require('express');
const router = express.Router({ mergeParams: true });
const auth = require('../middleware/auth');
const Task = require('../models/Task');
const TaskUpdate = require('../models/TaskUpdate');

// add subtask
router.post('/', auth, async (req, res) => {
  const { title } = req.body;
  if (!title) return res.status(400).json({ message: 'Title required' });

  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    // assignee can only add to their own task
    if (req.user.role === 'assignee' && task.assignee.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const sub = { title };
    task.subtasks.push(sub);
    task.updatedAt = Date.now();
    await task.save();

    // log update
    await TaskUpdate.create({
      task: task._id,
      updateType: 'subtask_add',
      newValue: sub,
      updatedBy: req.user.id
    });

    const io = req.app.get('io');
    if (io) io.emit('taskUpdated', { taskId: task._id, assignee: task.assignee });

    res.status(201).json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// update subtask
router.patch('/:subId', auth, async (req, res) => {
  const { subId } = req.params;
  const updates = {};
  const allowed = ['title', 'status', 'progress'];
  allowed.forEach(f => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });
  if (Object.keys(updates).length === 0) return res.status(400).json({ message: 'No updates' });

  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    if (req.user.role === 'assignee' && task.assignee.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const sub = task.subtasks.id(subId);
    if (!sub) return res.status(404).json({ message: 'Subtask not found' });

    for (const k of Object.keys(updates)) {
      sub[k] = updates[k];
    }
    sub.updatedAt = Date.now();

    // if status->Completed, progress=100 and vice versa
    if (updates.status === 'Completed') sub.progress = 100;
    if (updates.progress === 100) sub.status = 'Completed';

    task.updatedAt = Date.now();
    await task.save();

    await TaskUpdate.create({
      task: task._id,
      updateType: 'subtask_update',
      oldValue: null,
      newValue: { subId, updates },
      updatedBy: req.user.id
    });

    const io = req.app.get('io');
    if (io) io.emit('taskUpdated', { taskId: task._id, assignee: task.assignee });

    res.json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
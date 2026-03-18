const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

const Task = require('../models/Task');
const User = require('../models/User');
const Project = require('../models/Project');

// must be manager or admin
const requireManager = (req, res, next) => {
  if (req.user.role === 'manager' || req.user.role === 'admin') return next();
  return res.status(403).json({ message: 'Forbidden' });
};

// assignee-wise performance (counts + progress)
router.get('/assignees', auth, requireManager, async (req, res) => {
  try {
    const assignees = await User.find({ role: 'assignee' }).lean();
    const data = [];
    for (const u of assignees) {
      const tasks = await Task.find({ assignee: u._id }).lean();
      const total = tasks.length;
      const completed = tasks.filter(t => t.status === 'Completed').length;
      const progressSum = tasks.reduce((sum, t) => sum + (t.progress || 0), 0);
      // percent based on completed tasks / total tasks
      const percent = total ? Math.round((completed / total) * 100) : 0;
      data.push({
        assignee: { id: u._id, name: u.name },
        total,
        completed,
        overallProgress: total ? Math.round(progressSum / total) : 0,
        percent
      });
    }
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// project-wise task completion
router.get('/projects', auth, requireManager, async (req, res) => {
  try {
    const projects = await Project.find().lean();
    const data = [];
    for (const p of projects) {
      const tasks = await Task.find({ project: p._id }).lean();
      const total = tasks.length;
      const completed = tasks.filter(t => t.status === 'Completed').length;
      data.push({ project: { id: p._id, name: p.name }, total, completed });
    }
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// detailed assignee performance (for manager detail view)
router.get('/assignee/:uid', auth, requireManager, async (req, res) => {
  try {
    const assignee = await User.findById(req.params.uid).lean();
    if (!assignee) return res.status(404).json({ message: 'User not found' });

    const tasks = await Task.find({ assignee: req.params.uid })
      .populate('project', 'name')
      .lean();

    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'Completed').length;
    const inProgress = tasks.filter(t => t.status === 'In Progress').length;
    const notStarted = tasks.filter(t => t.status === 'Not Started').length;
    const percent = total ? Math.round((completed / total) * 100) : 0;

    const overdue = tasks.filter(t => {
      if (!t.dueDate || t.status === 'Completed') return false;
      return new Date(t.dueDate) < new Date();
    }).length;

    const highPriority = tasks.filter(t => t.priority === 'High' && t.status !== 'Completed').length;

    // last month stats
    const since = new Date();
    since.setMonth(since.getMonth() - 1);
    const recentTasks = tasks.filter(t => new Date(t.createdAt) >= since);
    const recentCompleted = recentTasks.filter(t => t.status === 'Completed').length;
    const recentInProgress = recentTasks.filter(t => t.status === 'In Progress').length;
    const recentNotStarted = recentTasks.filter(t => t.status === 'Not Started').length;

    res.json({
      assignee: { id: assignee._id, name: assignee.name, email: assignee.email },
      taskStats: {
        total,
        completed,
        inProgress,
        notStarted,
        percent,
        overdue,
        highPriority
      },
      recentStats: {
        recentTasks: recentTasks.length,
        recentCompleted,
        recentInProgress,
        recentNotStarted
      },
      tasks
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// priority-based distribution
router.get('/priorities', auth, requireManager, async (req, res) => {
  try {
    const counts = await Task.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);
    res.json(counts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// top-performer endpoints removed per request; analytics now only includes basic summaries.




module.exports = router;
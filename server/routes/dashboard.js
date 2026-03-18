const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Task = require('../models/Task');
const Project = require('../models/Project');
const Team = require('../models/Team');
const User = require('../models/User');

router.get('/', auth, async (req, res) => {
  try {
    // personal view for assignee
    if (req.user.role === 'assignee') {
      const totalTasks = await Task.countDocuments({ assignee: req.user.id });
      const completedTasks = await Task.countDocuments({ assignee: req.user.id, status: 'Completed' });
      const pendingTasks = await Task.countDocuments({ assignee: req.user.id, status: { $in: ['Not Started', 'In Progress'] } });
      const tasks = await Task.find({ assignee: req.user.id })
        .populate('project', 'name')
        .lean();
      // compute overall progress if desired
      const overallProgress = tasks.length
        ? Math.round(tasks.reduce((sum, t) => sum + (t.progress || 0), 0) / tasks.length)
        : 0;

      return res.json({ totalTasks, completedTasks, pendingTasks, tasks, overallProgress });
    }

    // manager or admin view
    const totalTasks = await Task.countDocuments();
    const completedTasks = await Task.countDocuments({ status: 'Completed' });
    const pendingTasks = await Task.countDocuments({ status: { $in: ['Not Started', 'In Progress'] } });

    // per-assignee summary
    const assignees = await User.find({ role: 'assignee' }).lean();
    const perAssignee = [];
    for (const user of assignees) {
      const userTasks = await Task.find({ assignee: user._id }).lean();
      const total = userTasks.length;
      const completed = userTasks.filter(t => t.status === 'Completed').length;
      const progressSum = userTasks.reduce((sum, t) => sum + (t.progress || 0), 0);
      perAssignee.push({
        user: { id: user._id, name: user.name },
        total,
        completed,
        overallProgress: total ? Math.round(progressSum / total) : 0,
        tasks: userTasks
      });
    }

    // summary cards
    const overdueTasks = await Task.countDocuments({ dueDate: { $lt: new Date() }, status: { $ne: 'Completed' } });

    res.json({
      totalTasks,
      
      completedTasks,
      pendingTasks,
      overdueTasks,
      perAssignee
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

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

// assignee-wise performance (counts + progress) - using aggregation pipeline
router.get('/assignees', auth, requireManager, async (req, res) => {
  try {
    // Optimize: Use aggregation pipeline to compute stats in MongoDB (no N queries)
    const data = await Task.aggregate([
      { $group: {
        _id: '$assignee',
        total: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
        progressSum: { $sum: { $ifNull: ['$progress', 0] } }
      }},
      { $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'assigneeData'
      }},
      { $unwind: '$assigneeData' },
      { $match: { 'assigneeData.role': 'assignee' } },
      { $project: {
        _id: 0,
        assignee: {
          id: '$_id',
          name: '$assigneeData.name'
        },
        total: 1,
        completed: 1,
        overallProgress: { $cond: [{ $gt: ['$total', 0] }, { $round: [{ $divide: ['$progressSum', '$total'] }, 0] }, 0] },
        percent: { $cond: [{ $gt: ['$total', 0] }, { $round: [{ $multiply: [{ $divide: ['$completed', '$total'] }, 100] }, 0] }, 0] }
      }},
      { $sort: { completed: -1 } }
    ]);
    
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// project-wise task completion - using aggregation
router.get('/projects', auth, requireManager, async (req, res) => {
  try {
    // Optimize: Single aggregation query instead of loop
    const data = await Task.aggregate([
      { $group: {
        _id: '$project',
        total: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } }
      }},
      { $lookup: {
        from: 'projects',
        localField: '_id',
        foreignField: '_id',
        as: 'projectData'
      }},
      { $unwind: '$projectData' },
      { $project: {
        _id: 0,
        project: {
          id: '$_id',
          name: '$projectData.name'
        },
        total: 1,
        completed: 1
      }}
    ]);
    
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

    // Optimize: Single aggregation query for all stats
    const now = new Date();
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const stats = await Task.aggregate([
      { $match: { assignee: req.params.uid } },
      { $facet: {
        allStats: [
          { $group: {
            _id: null,
            total: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
            inProgress: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
            notStarted: { $sum: { $cond: [{ $eq: ['$status', 'Not Started'] }, 1, 0] } },
            overdue: { $sum: { $cond: [
              { $and: [
                { $lt: ['$dueDate', now] },
                { $ne: ['$status', 'Completed'] }
              ]}, 1, 0] 
            }},
            highPriority: { $sum: { $cond: [
              { $and: [
                { $eq: ['$priority', 'High'] },
                { $ne: ['$status', 'Completed'] }
              ]}, 1, 0] 
            }}
          }}
        ],
        recentStats: [
          { $match: { createdAt: { $gte: monthAgo } } },
          { $group: {
            _id: null,
            recentTasks: { $sum: 1 },
            recentCompleted: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
            recentInProgress: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
            recentNotStarted: { $sum: { $cond: [{ $eq: ['$status', 'Not Started'] }, 1, 0] } }
          }}
        ],
        tasksList: [
          { $lookup: {
            from: 'projects',
            localField: 'project',
            foreignField: '_id',
            as: 'projectData'
          }},
          { $unwind: { path: '$projectData', preserveNullAndEmptyArrays: true } },
          { $project: {
            title: 1,
            description: 1,
            status: 1,
            priority: 1,
            progress: 1,
            dueDate: 1,
            remark: 1,
            createdAt: 1,
            updatedAt: 1,
            project: '$projectData'
          }}
        ]
      }}
    ]);

    const allStats = stats[0].allStats[0] || {};
    const recentStats = stats[0].recentStats[0] || {};
    const tasks = stats[0].tasksList || [];

    const percent = allStats.total ? Math.round((allStats.completed / allStats.total) * 100) : 0;

    res.json({
      assignee: { id: assignee._id, name: assignee.name, email: assignee.email },
      taskStats: {
        total: allStats.total || 0,
        completed: allStats.completed || 0,
        inProgress: allStats.inProgress || 0,
        notStarted: allStats.notStarted || 0,
        percent,
        overdue: allStats.overdue || 0,
        highPriority: allStats.highPriority || 0
      },
      recentStats: {
        recentTasks: recentStats.recentTasks || 0,
        recentCompleted: recentStats.recentCompleted || 0,
        recentInProgress: recentStats.recentInProgress || 0,
        recentNotStarted: recentStats.recentNotStarted || 0
      },
      tasks
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// priority-based distribution using aggregation
router.get('/priorities', auth, requireManager, async (req, res) => {
  try {
    const counts = await Task.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } } } },
      { $sort: { _id: 1 } }
    ]);
    res.json(counts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

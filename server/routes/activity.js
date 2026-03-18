const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const ActivityLog = require('../models/ActivityLog');

// get activity logs
router.get('/', auth, async (req, res) => {
  try {
    const query = {};
    // assignees only see their own actions
    if (req.user.role === 'assignee') {
      query.user = req.user.id;
    }
    // optionally filter by since, action, userId (manager/admin only)
    if (req.query.since) {
      query.timestamp = { $gte: new Date(req.query.since) };
    }
    if (req.query.action) {
      query.action = req.query.action;
    }
    if (req.query.userId && (req.user.role === 'manager' || req.user.role === 'admin')) {
      query.user = req.query.userId;
    }

    const logs = await ActivityLog.find(query)
      .sort({ timestamp: -1 })
      .limit(200)
      .populate('user', 'name email role')
      .lean();
    res.json(logs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

const Project = require('../models/Project');
const ActivityLog = require('../models/ActivityLog');

// list projects: managers see all, assignees see ones they belong to or can create
router.get('/', auth, async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'assignee') {
      query.members = req.user.id;
    }
    const projects = await Project.find(query).lean();
    res.json(projects);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});


// assignee or manager can create a project
router.post('/', auth, async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ message: 'Name required' });

  try {
    const project = await Project.create({
      name,
      description,
      members: [req.user.id],
      lastUpdated: Date.now()
    });

    await ActivityLog.create({
      user: req.user.id,
      action: 'create_project',
      details: { project: project._id }
    });

    res.status(201).json(project);
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: 'Error creating project' });
  }
});

module.exports = router;
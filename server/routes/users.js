const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');

// return all assignees (and possibly managers) for manager use
router.get('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'manager' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const users = await User.find().select('name email role avatar').lean();
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// get single user (for profile/avatar)
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    // allow managers to view any profile, otherwise ensure requesting own id
    if (req.user.role !== 'manager' && req.user.id !== id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const user = await User.findById(id).select('-password').lean();
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// update avatar
router.put('/:id/avatar', auth, async (req, res) => {
  try {
    const { id } = req.params;
    if (req.user.role !== 'manager' && req.user.id !== id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const { avatarUrl } = req.body;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.avatar = avatarUrl;
    await user.save();
    res.json({ avatar: user.avatar });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// update profile (name, email, bio, role, avatar)
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    // allow user to update their own profile or managers/admins to update anyone
    if (req.user.role !== 'manager' && req.user.id !== id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const { name, email, role, bio, avatar, nickname, gender, country, language, timezone } = req.body;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (name) user.name = name;
    if (email) user.email = email;
    if (bio !== undefined) user.bio = bio;
    if (avatar) user.avatar = avatar;
    if (nickname !== undefined) user.nickname = nickname;
    if (gender !== undefined) user.gender = gender;
    if (country !== undefined) user.country = country;
    if (language !== undefined) user.language = language;
    if (timezone !== undefined) user.timezone = timezone;
    // only managers or admins may change roles
    if (role && (req.user.role === 'manager' || req.user.role === 'admin')) {
      user.role = role;
    }

    await user.save();
    // return updated user without password
    const safe = user.toObject();
    delete safe.password;
    res.json({ message: 'Profile updated', user: safe });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
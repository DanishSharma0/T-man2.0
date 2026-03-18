const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ['manager', 'assignee', 'admin'],
    default: 'assignee'
  },
  avatar: String,
  bio: { type: String, default: '' }, // a short personal description/profile bio
  nickname: { type: String, default: '' },
  gender: { type: String, enum: ['Male','Female','Other',''], default: '' },
  country: { type: String, default: '' },
  language: { type: String, default: '' },
  timezone: { type: String, default: '' }
});

module.exports = mongoose.model('User', UserSchema);

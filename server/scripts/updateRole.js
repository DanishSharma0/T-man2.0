const mongoose = require('mongoose');
const dotenv = require('dotenv');
const argv = require('yargs/yargs')(process.argv.slice(2)).argv;

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tman_db';

async function run() {
  const identifier = argv.name || argv.email;
  const byEmail = !!argv.email;
  const newRole = argv.role || 'assignee';
  if (!identifier) {
    console.error('Usage: node updateRole.js --name "Danish Sharma" --role assignee  OR --email danish@example.com --role assignee');
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  const User = require('../models/User');

  const query = byEmail ? { email: identifier } : { name: identifier };
  const user = await User.findOne(query);
  if (!user) {
    console.error('User not found for', query);
    process.exit(2);
  }

  console.log('Current user:', user.name, user.email, 'role=', user.role);
  user.role = newRole;
  await user.save();
  console.log('Updated role ->', user.role);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(10);
});

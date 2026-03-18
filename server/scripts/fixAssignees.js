const mongoose = require('mongoose');
const User = require('../models/User');
const Task = require('../models/Task');

async function main(){
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tman');
  const users = await User.find().lean();
  const userIds = users.map(u=>u._id.toString());
  const tasks = await Task.find().lean();
  console.log('Total tasks', tasks.length);
  for(const t of tasks){
    const aid = t.assignee ? (t.assignee._id ? t.assignee._id.toString() : t.assignee.toString()) : null;
    if(aid && !userIds.includes(aid)){
      console.log('task with missing assignee', t._id.toString(), t.title, aid);
      // clear it
      await Task.findByIdAndUpdate(t._id, { $unset: { assignee: 1 } });
      console.log('  -> cleared assignee field');
    }
  }
  process.exit();
}
main();

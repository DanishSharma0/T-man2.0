const mongoose = require('mongoose');
const Task = require('../models/Task');

async function main(){
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tman');
  const tasks = await Task.find().lean();
  console.log(tasks.map(t=>({id:t._id.toString(), title:t.title, assignee:t.assignee}))); 
  process.exit();
}

main().catch(err=>{console.error(err);process.exit(1);});

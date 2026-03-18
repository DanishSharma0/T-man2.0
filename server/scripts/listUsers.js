const mongoose = require('mongoose');
const User = require('../models/User');

async function main(){
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tman');
  const users = await User.find().lean();
  console.log(users.map(u=>({id:u._id.toString(), name:u.name, email:u.email, role:u.role}))); 
  process.exit();
}

main().catch(err=>{console.error(err);process.exit(1);});

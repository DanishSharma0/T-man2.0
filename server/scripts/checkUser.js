const mongoose = require('mongoose');
const User = require('../models/User');

async function main(){
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/tman');
  const id = process.argv[2];
  const u = await User.findById(id).lean();
  console.log('result for',id, u);
  process.exit();
}

main().catch(err=>{console.error(err);process.exit(1);});

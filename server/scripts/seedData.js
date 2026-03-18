const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/tman';

async function seedData() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Project.deleteMany({});
    await Task.deleteMany({});
    console.log('🧹 Cleared existing data');

    // Create users
    const managerPassword = await bcrypt.hash('password123', 10);
    const assigneePassword = await bcrypt.hash('password123', 10);

    const manager = await User.create({
      name: 'Demo Manager',
      email: 'demo@tman.com',
      password: managerPassword,
      role: 'manager',
      bio: 'I manage the team and keep things running smoothly.',
      nickname: 'Boss',
      gender: 'Other',
      country: 'USA',
      language: 'English',
      timezone: 'America/New_York'
    });

    const assignee = await User.create({
      name: 'Danish Sharma',
      email: 'hunter7501243@gmail.com',
      password: assigneePassword,
      role: 'assignee',
      bio: 'Frontend developer working on the T-MAN project.',
      nickname: 'Dani',
      gender: 'Male',
      country: 'India',
      language: 'English',
      timezone: 'Asia/Kolkata'
    });

    console.log('👤 Created users:');
    console.log(`   - Manager: ${manager.email}`);
    console.log(`   - Assignee: ${assignee.email}`);

    // Create project
    const project = await Project.create({
      name: 'Website Redesign 2024',
      description: 'Complete redesign of the company website with modern UI/UX',
      status: 'In Progress',
      lastUpdated: new Date(),
      members: [manager._id, assignee._id]
    });

    console.log(`📁 Created project: ${project.name}`);

    // Create tasks
    const now = new Date();
    const tasks = await Task.insertMany([
      {
        title: 'Design Homepage Layout',
        description: 'Create mockups for the new homepage design with modern styling',
        status: 'Completed',
        priority: 'High',
        progress: 100,
        remark: 'Completed with client approval',
        project: project._id,
        assignee: assignee._id,
        createdBy: manager._id,
        hasBeenAssigned: true,
        completedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        dueDate: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
        subtasks: [
          {
            title: 'Create wireframes',
            status: 'Completed',
            progress: 100
          },
          {
            title: 'Apply brand colors',
            status: 'Completed',
            progress: 100
          }
        ]
      },
      {
        title: 'Develop Navigation Component',
        description: 'Build responsive navigation bar with dropdown menus',
        status: 'In Progress',
        priority: 'High',
        progress: 65,
        remark: 'Working on responsive design for mobile',
        project: project._id,
        assignee: assignee._id,
        createdBy: manager._id,
        hasBeenAssigned: true,
        dueDate: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
        subtasks: [
          {
            title: 'Desktop layout',
            status: 'Completed',
            progress: 100
          },
          {
            title: 'Mobile responsive',
            status: 'In Progress',
            progress: 50
          },
          {
            title: 'Hamburger menu',
            status: 'Not Started',
            progress: 0
          }
        ]
      },
      {
        title: 'Create Footer Section',
        description: 'Design and implement footer with links, social media, and contact info',
        status: 'In Progress',
        priority: 'Medium',
        progress: 40,
        remark: 'Waiting for social media handles from marketing team',
        project: project._id,
        assignee: assignee._id,
        createdBy: manager._id,
        hasBeenAssigned: true,
        dueDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        subtasks: [
          {
            title: 'Design footer layout',
            status: 'Completed',
            progress: 100
          },
          {
            title: 'Add contact form',
            status: 'In Progress',
            progress: 60
          }
        ]
      },
      {
        title: 'Implement Search Functionality',
        description: 'Add a search bar with filtering capabilities',
        status: 'Not Started',
        priority: 'Medium',
        progress: 0,
        remark: '',
        project: project._id,
        assignee: assignee._id,
        createdBy: manager._id,
        hasBeenAssigned: true,
        dueDate: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000), // 2 days ago (OVERDUE)
        subtasks: []
      },
      {
        title: 'Style All Pages',
        description: 'Apply consistent CSS styling and Tailwind classes across all pages',
        status: 'Not Started',
        priority: 'High',
        progress: 0,
        remark: '',
        project: project._id,
        assignee: assignee._id,
        createdBy: manager._id,
        hasBeenAssigned: true,
        dueDate: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000), // 10 days from now
        subtasks: []
      },
      {
        title: 'API Integration Testing',
        description: 'Test all API endpoints and fix any integration issues',
        status: 'In Progress',
        priority: 'High',
        progress: 80,
        remark: 'Testing payment gateway integration',
        project: project._id,
        assignee: assignee._id,
        createdBy: manager._id,
        hasBeenAssigned: true,
        dueDate: new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000), // 1 day from now
        subtasks: [
          {
            title: 'User auth endpoints',
            status: 'Completed',
            progress: 100
          },
          {
            title: 'Payment endpoints',
            status: 'In Progress',
            progress: 90
          },
          {
            title: 'Notification system',
            status: 'Not Started',
            progress: 0
          }
        ]
      }
    ]);

    console.log(`✅ Created ${tasks.length} tasks with various statuses:`);
    tasks.forEach(task => {
      console.log(`   - ${task.title} (${task.status}) - ${task.progress}%`);
    });

    console.log('\n🎉 Seed data created successfully!');
    console.log('\n📊 Summary:');
    console.log('   1 Manager Account');
    console.log('   1 Assignee Account');
    console.log('   1 Project');
    console.log('   6 Tasks (various statuses)');
    console.log('\n🔓 Login credentials:');
    console.log('   Manager: demo@tman.com / password123');
    console.log('   Assignee: hunter7501243@gmail.com / password123');

    await mongoose.connection.close();
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
}

seedData();

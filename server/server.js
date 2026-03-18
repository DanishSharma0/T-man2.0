const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const morgan = require('morgan');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const http = require('http');
const { Server: SocketIOServer } = require('socket.io');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tman_db';

// build http+io server
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: { origin: '*' }
});

app.set('io', io);

// static files for uploads (attachments)
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

io.on('connection', (socket) => {
  console.log('socket connected', socket.id);
});

// Models
const User = require('./models/User');
const Project = require('./models/Project');
const Task = require('./models/Task');
const Team = require('./models/Team');

// Routes
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const tasksRoutes = require('./routes/tasks');
const subtasksRoutes = require('./routes/subtasks');
const projectsRoutes = require('./routes/projects');
const analyticsRoutes = require('./routes/analytics');
const usersRoutes = require('./routes/users');
const activityRoutes = require('./routes/activity');

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/tasks/:id/subtasks', subtasksRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/activity', activityRoutes);

// Simple root
app.get('/', (req, res) => {
  res.send({ ok: true, message: 'T-MAN API' });
});

// Connect DB and seed
mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected');

    // Seed a default user and sample data if not present
    const existing = await User.findOne({ email: 'demo@tman.com' });
    if (!existing) {
      // create one manager and one assignee for demonstration
      const hashed = await bcrypt.hash('password123', 10);
      const manager = await User.create({
        name: 'Demo Manager',
        email: 'demo@tman.com',
        password: hashed,
        role: 'manager'
      });

      const assignee = await User.create({
        name: 'Demo Assignee',
        email: 'employee@tman.com',
        password: hashed,
        role: 'assignee'
      });

      const team = await Team.create({ name: 'Core Team', members: [manager._id, assignee._id] });

      const projects = await Project.create([
        {
          name: 'Website Redesign',
          description: 'Update company website',
          status: 'Active',
          lastUpdated: new Date(),
          members: [manager._id, assignee._id]
        },
        {
          name: 'Mobile App',
          description: 'Build an iOS/Android client',
          status: 'Planning',
          lastUpdated: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3),
          members: [manager._id]
        }
      ]);

      await Task.create([
        {
          title: 'Design landing',
          description: 'Create wireframes and mockups',
          status: 'Completed',
          priority: 'High',
          progress: 100,
          project: projects[0]._id,
          assignee: assignee._id,
          updatedAt: new Date(),
          subtasks: [
            { title: 'Header design', status: 'Completed', progress: 100 },
            { title: 'Footer design', status: 'Completed', progress: 100 }
          ]
        },
        {
          title: 'Implement auth',
          status: 'In Progress',
          priority: 'Medium',
          progress: 40,
          project: projects[0]._id,
          assignee: assignee._id,
          subtasks: [
            { title: 'Register endpoint', status: 'Completed', progress: 100 },
            { title: 'Login UI', status: 'In Progress', progress: 50 }
          ]
        },
        {
          title: 'Setup CI',
          status: 'Not Started',
          priority: 'Low',
          progress: 0,
          project: projects[1]._id,
          assignee: manager._id
        }
      ]);

      console.log('Seeded demo manager/assignee and sample data');
    }
  })
  .catch((err) => console.error('Mongo connect error', err));

server.listen(PORT, () => console.log('Server running on port', PORT));

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const registrationRoutes = require('./routes/registration');
const authRoutes = require('./routes/auth');
const academicsRoutes = require('./routes/academics');
const studentRoutes = require('./routes/students');
const teacherRoutes = require('./routes/teachers');
const attendanceRoutes = require('./routes/attendance');
const timetableRoutes = require('./routes/timetable');
const examinationRoutes = require('./routes/examinations');
const homeworkRoutes = require('./routes/homework');
const feeRoutes = require('./routes/fees');
const parentRoutes = require('./routes/parents');
const leaveRoutes = require('./routes/leaves');
const announcementRoutes = require('./routes/announcements');
const dashboardRoutes = require('./routes/dashboard');
const settingsRoutes = require('./routes/settings');
const reportRoutes = require('./routes/reports');
const classroomRoutes = require('./routes/classroom');

const { errorHandler } = require('./middleware/errorHandler');
const { mainPool, templatePool } = require('./config/database');
const { getAppConfig } = require('./config/appConfig');

const app = express();

const allowedOrigins = [
  'https://ams.lytic.co.in',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow mobile apps / server-to-server calls (no Origin) and whitelisted web origins
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json());

// Public endpoints
app.get('/privacy-policy', (req, res) => {
  res.sendFile(require('path').join(__dirname, '../../apps/web/public/ams-privacy-policy.html'));
});

app.get('/api/app-version', (req, res) => {
  res.json({
    success: true,
    minVersionCode: Number(process.env.MIN_ANDROID_VERSION_CODE || 1),
    latestVersionCode: Number(process.env.LATEST_ANDROID_VERSION_CODE || 1),
    storeUrl: 'https://play.google.com/store/apps/details?id=com.ams.lytic',
  });
});

app.get('/api/health', (req, res) => {
  const cfg = getAppConfig();
  res.json({
    success: true,
    message: 'LyticLearn ERP API is running',
    ...cfg,
  });
});

app.get('/api/app-config', (req, res) => {
  res.json({
    success: true,
    ...getAppConfig(),
  });
});

app.get('/api/db-check', async (req, res) => {
  try {
    const mainResult = await mainPool.query(
      'SELECT current_database() AS database_name'
    );

    const templateResult = await templatePool.query(
      'SELECT current_database() AS database_name'
    );

    res.json({
      success: true,
      databases: {
        main: mainResult.rows[0].database_name,
        template: templateResult.rows[0].database_name,
      },
    });
  } catch (error) {
    console.error('Database connection check failed:', error.message);

    res.status(500).json({
      success: false,
      message: 'Database connection failed. Check backend configuration.',
    });
  }
});

app.use('/api', registrationRoutes);
app.use('/api/auth', authRoutes);

// Protected ERP module routes
app.use('/api/academics', academicsRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/timetable', timetableRoutes);
app.use('/api/examinations', examinationRoutes);
app.use('/api/homework', homeworkRoutes);
app.use('/api/fees', feeRoutes);
app.use('/api/parents', parentRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/classroom', classroomRoutes);

// Mount academics router for /api/classes, /api/sections, /api/subjects, /api/academic-years
app.use('/api', academicsRoutes);

// Centralized error handling
app.use(errorHandler);

module.exports = app;

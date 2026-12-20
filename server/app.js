import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import departmentRoutes from './routes/departmentRoutes.js';
import subjectRoutes from './routes/subjectRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import {
  adminFacultyRouter,
  facultySelfRouter,
} from './routes/facultyRoutes.js';
import subjectAssignmentRoutes from './routes/subjectAssignmentRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import announcementRoutes from './routes/announcementRoutes.js';
import {
  feedbackRouter,
  adminFeedbackRouter,
} from './routes/feedbackRoutes.js';
import errorHandler from './middleware/errorHandler.js';
import { ERROR_CODES } from './utils/constants.js';

const app = express();

// Security headers
app.use(helmet());

// CORS configuration
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Public & Core Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Admin Master Data & Management Routes
app.use('/api/admin/departments', departmentRoutes);
app.use('/api/admin/subjects', subjectRoutes);
app.use('/api/admin/students', studentRoutes);
app.use('/api/admin/faculty', adminFacultyRouter);
app.use('/api/admin/subject-assignments', subjectAssignmentRoutes);
app.use('/api/admin/feedback', adminFeedbackRouter);

// Faculty Scoped Routes
app.use('/api/faculty', facultySelfRouter);

// Shared / Role-Guarded Domain Routes
app.use('/api/attendance', attendanceRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/feedback', feedbackRouter);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'API route not found',
    code: ERROR_CODES.NOT_FOUND,
  });
});

// Centralized error handler
app.use(errorHandler);

export default app;

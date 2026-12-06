import { Router } from 'express';
import { loginController, meController } from '../controllers/authController.ts';
import {
  createSessionController,
  endSessionController,
  getSessionController,
  issueQrTokenMetaController,
  listSessionsController,
  updateOtpMetaController,
} from '../controllers/sessionController.ts';
import {
  listAttendanceController,
  reportsController,
  syncAttendanceBatchController,
  syncStatusController,
  verifyAttendanceController,
} from '../controllers/attendanceController.ts';
import { requireAuth, requireRole } from '../middleware/auth.ts';

export const apiRouter = Router();

// Public auth endpoint
apiRouter.post('/auth/login', loginController);
apiRouter.get('/auth/me', requireAuth, meController);

// Session endpoints (GET allowed for authenticated teachers/students to pre-cache public keys; mutations strictly Teacher-only)
apiRouter.get('/sessions', requireAuth, listSessionsController);
apiRouter.get('/sessions/:id', requireAuth, getSessionController);
apiRouter.post('/sessions', requireAuth, requireRole('teacher'), createSessionController);
apiRouter.post('/sessions/:id/end', requireAuth, requireRole('teacher'), endSessionController);
apiRouter.post('/sessions/:id/qr-token', requireAuth, requireRole('teacher'), issueQrTokenMetaController);
apiRouter.post('/sessions/:id/otp', requireAuth, requireRole('teacher'), updateOtpMetaController);

// Attendance & synchronization endpoints
apiRouter.get('/attendance', requireAuth, listAttendanceController);
apiRouter.post('/attendance/verify', requireAuth, verifyAttendanceController);
apiRouter.post('/attendance/sync', requireAuth, syncAttendanceBatchController);
apiRouter.get('/reports', requireAuth, requireRole('teacher'), reportsController);
apiRouter.get('/sync/status', requireAuth, syncStatusController);

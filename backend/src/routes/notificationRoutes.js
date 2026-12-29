import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  registerPushToken,
} from '../controllers/notificationController.js';

const router = Router();

router.use(authMiddleware);

router.get('/', listNotifications);
router.post('/read-all', markAllNotificationsRead);
router.post('/register-token', registerPushToken);
router.post('/:id/read', markNotificationRead);

export default router;

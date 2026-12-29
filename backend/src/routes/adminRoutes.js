import { Router } from 'express';
import {
  adminAuthMiddleware,
  adminLogin,
  getAdminOverview,
  sendAdminNotification,
  removeAdminNotification,
} from '../controllers/adminController.js';

const router = Router();

router.post('/login', adminLogin);
router.get('/overview', adminAuthMiddleware, getAdminOverview);
router.post('/notifications', adminAuthMiddleware, sendAdminNotification);
router.delete('/notifications/:id', adminAuthMiddleware, removeAdminNotification);

export default router;

import { Router } from 'express';
import {
  bootstrapAdmin,
  getBootstrapStatus,
  getMe,
  login,
  logout,
  register,
  updateProfile,
} from '../controllers/authController.ts';
import { authenticate } from '../middleware/auth.ts';
import { authRateLimiter } from '../middleware/rateLimiter.ts';

const router = Router();

router.post('/register', authRateLimiter, register);
router.post('/login', authRateLimiter, login);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, updateProfile);
router.get('/bootstrap-status', getBootstrapStatus);
router.post('/bootstrap-admin', authRateLimiter, bootstrapAdmin);

export default router;

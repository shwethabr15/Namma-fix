import { Router } from 'express';
import {
  getActivityLogs,
  getCategoryAnalytics,
  getDashboardAnalytics,
  getMonthlyAnalytics,
  getPublicSummary,
} from '../controllers/analyticsController.ts';
import { authenticate, authorize } from '../middleware/auth.ts';

const router = Router();

router.get('/public-summary', getPublicSummary);
router.get('/dashboard', authenticate, getDashboardAnalytics);
router.get('/categories', authenticate, getCategoryAnalytics);
router.get('/monthly', authenticate, getMonthlyAnalytics);
router.get('/logs', authenticate, authorize('admin'), getActivityLogs);

export default router;

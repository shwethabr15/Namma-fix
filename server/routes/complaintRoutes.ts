import { Router } from 'express';
import {
  assignComplaint,
  createComplaint,
  deleteComplaint,
  getComplaintById,
  listComplaints,
  updateComplaint,
  updateComplaintStatus,
} from '../controllers/complaintController.ts';
import { authenticate, authorize } from '../middleware/auth.ts';
import { uploadComplaintImages } from '../middleware/upload.ts';

const router = Router();

router.use(authenticate);

router.post(
  '/',
  authorize('citizen', 'admin'),
  uploadComplaintImages.array('images', 5),
  createComplaint
);
router.get('/', listComplaints);
router.get('/:id', getComplaintById);
router.put('/:id', authorize('citizen', 'admin'), updateComplaint);
router.delete('/:id', authorize('citizen', 'admin'), deleteComplaint);
router.patch('/:id/assign', authorize('admin'), assignComplaint);
router.patch(
  '/:id/status',
  authorize('official', 'admin'),
  uploadComplaintImages.array('evidence', 5),
  updateComplaintStatus
);

export default router;

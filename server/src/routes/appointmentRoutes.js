import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/appointmentController.js';
import { stats } from '../controllers/adminController.js';

const router = Router();
router.use(protect);

router.post('/', authorize('patient'), validate(c.bookSchema), c.book);
router.get('/mine', authorize('patient'), c.mine);
router.patch('/:id/cancel', authorize('patient'), c.cancelMine);
router.get('/doctor', authorize('doctor'), c.doctorDay);
router.patch('/:id/status', authorize('doctor', 'admin'), validate(c.statusSchema), c.updateStatus);
router.get('/', authorize('admin'), c.adminList);
router.get('/stats/overview', authorize('admin'), stats);

export default router;

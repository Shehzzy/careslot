import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/doctorController.js';

const router = Router();

// Doctor self-service (declared before /:id)
router.get('/me/profile', protect, authorize('doctor'), c.myProfile);
router.put('/me/schedule', protect, authorize('doctor'), validate(c.selfScheduleSchema), c.updateMySchedule);

// Admin management
router.get('/admin/all', protect, authorize('admin'), c.adminListDoctors);
router.post('/', protect, authorize('admin'), validate(c.doctorSchema), c.createDoctor);
router.put('/:id', protect, authorize('admin'), validate(c.doctorSchema), c.updateDoctor);
router.delete('/:id', protect, authorize('admin'), c.deactivateDoctor);

// Public
router.get('/', c.listDoctors);
router.get('/specialties', c.specialties);
router.get('/:id', c.getDoctor);
router.get('/:id/slots', c.doctorSlots);

export default router;

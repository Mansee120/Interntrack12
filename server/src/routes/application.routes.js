import { Router } from 'express';
import {
  createApplication,
  deleteApplication,
  getApplication,
  getStats,
  listApplications,
  updateApplication,
} from '../controllers/application.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createApplicationSchema,
  updateApplicationSchema,
} from '../validators/application.validators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.use(requireAuth);

router.get('/stats', asyncHandler(getStats));
router.get('/', asyncHandler(listApplications));
router.post('/', validate(createApplicationSchema), asyncHandler(createApplication));
router.get('/:id', asyncHandler(getApplication));
router.patch('/:id', validate(updateApplicationSchema), asyncHandler(updateApplication));
router.delete('/:id', asyncHandler(deleteApplication));

export default router;

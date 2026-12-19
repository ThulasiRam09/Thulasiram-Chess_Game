import { Router } from 'express';
import {
  editProfile,
  fetchLeaderboard,
  getPreferences,
  getProfile,
  updatePreferences,
} from '../controllers/userController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/profile', requireAuth, getProfile);
router.put('/profile', requireAuth, editProfile);
router.get('/preferences', requireAuth, getPreferences);
router.put('/preferences', requireAuth, updatePreferences);
router.get('/leaderboard', fetchLeaderboard);

export default router;

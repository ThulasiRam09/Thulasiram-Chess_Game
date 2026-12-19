import { Router } from 'express';
import { editProfile, fetchLeaderboard, getProfile } from '../controllers/userController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/profile', requireAuth, getProfile);
router.put('/profile', requireAuth, editProfile);
router.get('/leaderboard', fetchLeaderboard);

export default router;

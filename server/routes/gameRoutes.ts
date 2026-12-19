import { Router } from 'express';
import { checkRoom, getStats, recordComputerGame } from '../controllers/gameController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/stats', getStats);
router.get('/rooms/:roomCode', checkRoom);
router.post('/computer', optionalAuth, recordComputerGame);

export default router;

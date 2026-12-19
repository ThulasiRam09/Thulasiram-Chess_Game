import { Router } from 'express';
import { checkRoom, getGameById, getStats, recordComputerGame } from '../controllers/gameController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/stats', getStats);
router.get('/rooms/:roomCode', checkRoom);
router.get('/:gameId', getGameById);
router.post('/computer', optionalAuth, recordComputerGame);

export default router;

import { Router } from 'express';
import {
  exchangeOAuthSuccess,
  getProviders,
  handleGoogleOAuthCallback,
  login,
  me,
  register,
  startGoogleOAuth,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, me);
router.get('/providers', getProviders);
router.get('/google', startGoogleOAuth);
router.get('/google/callback', handleGoogleOAuthCallback);
router.get('/oauth2/success', exchangeOAuthSuccess);

export default router;

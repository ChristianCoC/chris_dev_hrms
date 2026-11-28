import { Router } from 'express';
import {
  registerUser,
  forgotPassword,
  resetPassword,
  activateAccount,
} from '../controllers/authController.js';
import { loginUser } from '../controllers/loginController.js';
import { authStrictLimiter } from '../middlewares/rateLimiter.js';

const router = Router();

// Endpoints públicos de autenticación con protección estricta contra fuerza bruta
router.post('/register', authStrictLimiter, registerUser);
router.post('/login', authStrictLimiter, loginUser);
router.post('/forgot-password', authStrictLimiter, forgotPassword);
router.post('/reset-password', authStrictLimiter, resetPassword);
router.post('/activate', authStrictLimiter, activateAccount);

export default router;

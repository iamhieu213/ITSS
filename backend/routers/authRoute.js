import express from 'express';
import { registerController, LoginController, LogoutController, sendOtpEmail, verifyOtpEmail, resetPassword, googleLoginController } from '../controllers/authController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
const router = express.Router();

router.post('/register', registerController);
router.post('/login', LoginController);
router.post('/logout', authenticate, LogoutController);
router.post('/google', googleLoginController);
router.post('/forgot-password/send-otp', sendOtpEmail);
router.post('/forgot-password/verify-otp', verifyOtpEmail);
router.post('/forgot-password/reset', resetPassword);
export default router;
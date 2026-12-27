import express from 'express';
import {
    userLogin, userRegister, userVerification, userVerificationByResendOtp, forgotPassword,
    forgotPasswordOtpVerification, resetPassword, refreshUserToken, logInOrRegisterUserWithGoogle,
    logInOrRegisterUserWithGoogleCallback
} from "../controllers/auth.controller.js";
import {authMiddleware} from "../middlewares/auth.middleware.js";
import { rateLimitFor } from '../middlewares/rateLimit.middleware.js';

const router = express.Router();

router.post('/login', rateLimitFor("login"), userLogin);
router.post('/register', rateLimitFor("register"), userRegister);
router.post('/otp/verification', authMiddleware, rateLimitFor("otpVerification"), userVerification);
router.post('/otp/verification/resend', authMiddleware, rateLimitFor("otpVerificationResend"), userVerificationByResendOtp);
router.post('/forgot/password', rateLimitFor("forgotPassword"), forgotPassword);
router.post('/forgot/password/otp/verification', rateLimitFor("forgotPasswordOtpVerification"), forgotPasswordOtpVerification);
router.post('/password/reset', resetPassword);
router.get('/token/refresh', authMiddleware, refreshUserToken);
router.get('/google', logInOrRegisterUserWithGoogle);
router.get('/google/callback', logInOrRegisterUserWithGoogleCallback);
// router.get('/check/google/credential', checkGoogleCredential);

export default router;


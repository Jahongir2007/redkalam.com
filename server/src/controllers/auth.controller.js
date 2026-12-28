import dotenv from 'dotenv';
dotenv.config();

import {
    getUserByEmailAndPassword,
    registerNewUserByEmail,
    verifyUserByOtpCode,
    resendOtpToUserById,
    updatePasswordWithResetToken,
    verifyUserByOtpCodeForPasswordChanging,
    passwordResetByEmail,
    loginOrRegisterUserWithGoogleData
} from "../services/auth.service.js";
import jwt from 'jsonwebtoken';
import AuthVerify from "auth-verify";
import {google} from "../../index.js"
import { User } from '../models/user.model.js';
import { isValidEmail } from '../helpers/email.helper.js';

const auth = new AuthVerify({});

export const userLogin = async (req, res, next) => {
    try{
        const { password } = req.body;

        const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
        if (!email || typeof password !== "string" || !password) {
            return res.status(401).json({
                message: "Email and password are required",
                data: {
                    success: false,
                }
            });
        }

        const result = await getUserByEmailAndPassword(email, password);

        if (!result.data.success) {
            return res.status(401).json(result);
        }

        return res.status(200).json(result);
    }catch(err){
        next(err);
    }
}

export const userRegister = async (req, res, next) => {
    try{
        const {username, password} = req.body;
        const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
        if (!email || typeof password !== "string" || !password) {
            return res.status(401).json({
                message: "Email and password are required",
                data: {
                    success: false,
                }
            });
        }
        
        const name = typeof username === "string" ? username.trim() : "";
        if (name.length < 2 || name.length > 50) {
            return res.status(400).json({
                message: "Name must be 2 to 50 characters",
                data: {
                    success: false
                }
            });
        }
        
        if(!isValidEmail(email)){
            return res.status(400).json({
                message: "Please enter a valid email address",
                data: {
                    success: false
                }
            })
        }

        const newUser = await registerNewUserByEmail(name, email, password);
        return res.status(200).json(newUser);
    }catch(err){
        next(err);
    }
}

export const userVerification = async (req, res, next) => {
    try{
        const {userId} = req.user;
        const {otpCode} = req.body;

         const email = typeof req.user.email === "string" ? req.user.email.trim().toLowerCase() : "";
        if (!email) {
            return res.status(401).json({
                message: "Email is required",
                data: {
                    success: false,
                }
            });
        }

        if (!otpCode) {
            return res.status(401).json(JSON.stringify({
                message: "Email or/and OTP code is/are not filled",
                data: {
                    success: false,
                }
            }))
        }

        const verifyUser = await verifyUserByOtpCode(userId, email, otpCode);
        return res.status(200).json(verifyUser);
    }catch(err){
        next(err);
    }
}

export const userVerificationByResendOtp = async (req, res, next) => {
    try{
        const {userId} = req.user;
        const email = typeof req.user.email === "string" ? req.user.email.trim().toLowerCase() : "";
        if (!email) {
            return res.status(401).json({
                message: "Email is required",
                data: {
                    success: false,
                }
            });
        }
        const resendOtpToUser = await resendOtpToUserById(userId, email);
        return res.status(200).json(resendOtpToUser);
    }catch(err){
        next(err);
    }
}

export const forgotPassword = async (req, res, next) => {
    try{
        const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
        if (!email) {
            return res.status(401).json({
                message: "Email is required",
                data: {
                    success: false,
                }
            });
        }
        
        const passwordReset = await passwordResetByEmail(email);
        console.log(passwordReset);
        return res.status(200).json(passwordReset);
    }catch(err){
        next(err);
    }
}

export const forgotPasswordOtpVerification = async (req, res, next) => {
    try {
        const {otpCode} = req.body;
         const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
        if (!email || typeof password !== "string" || !password) {
            return res.status(401).json({
                message: "Email is required",
                data: {
                    success: false,
                }
            });
        }
        if (!otpCode) {
            return res.status(401).json(JSON.stringify({
                message: "OTP code is required",
                data: {
                    success: false,
                }
            }))
        }

        const verifyUserByOtpCode = await verifyUserByOtpCodeForPasswordChanging(email, otpCode);
        return res.status(200).json(verifyUserByOtpCode);
    }catch(err){
        next(err);
    }
}

export const resetPassword = async (req, res, next) => {
    try {
        const {resetToken, password} = req.body;
        if (!resetToken || !password) {
            return res.status(400).json({
                message: "Reset token and password are required",
                data: {
                    success: false,
                }
            });
        }

        const result = await updatePasswordWithResetToken(resetToken, password);
        return res.status(result.data.success ? 200 : 400).json(result);
    }catch(err){
        next(err);
    }
}

export const refreshUserToken  = async (req, res, next) => {
    try{
        const {userId} = req.user;
        const user = await User.findById(userId)
            .select("username email isBanned isDeleted");

        if(!user || user.isDeleted){
            return res.status(401).json({
                message: "Unauthorized",
                data: {
                    success: false
                }
            });
        }

        const userToken = jwt.sign({userId: userId, username: user.username, email: user.email}, process.env.JWT_SECRET, {
            expiresIn: "20d"
        });

        return res.status(200).json({
            message: `User token refreshed`,
            data: {
                success: true,
                userToken,
            }
        });
    }catch(err){
        next(err);
    }
}

// const google = auth.oauth.google({
//     clientId: process.env.GOOGLE_CLIENT_ID,
//     clientSecret: process.env.GOOGLE_CLIENT_SECRET,
//     redirectUri: process.env.GOOGLE_REDIRECT_URI
// });

export const logInOrRegisterUserWithGoogle = async (req, res, next) => {
    try{
        google.redirect(res);
    }catch(err){
        next(err);
    }
}

export const logInOrRegisterUserWithGoogleCallback = async (req, res, next) => {
    try {
        // const code = req.query.code;
        const user = await google.callback(req);

        const authenticateUserWithGoogleData = await loginOrRegisterUserWithGoogleData(user);
        // return res.status(200).json(authenticateUserWithGoogleData);
        if((authenticateUserWithGoogleData.message === "User successfully registered with google data" || authenticateUserWithGoogleData.message === "Successfully verified with google data") && authenticateUserWithGoogleData.data.success && authenticateUserWithGoogleData.data.userToken){
            return res.redirect(
                `http://localhost:5173/auth/google/callback?token=${authenticateUserWithGoogleData.data.userToken}`
            );
        }else{
            console.log("Verification failed");
            console.log(authenticateUserWithGoogleData);
        }
    }catch(err){
        next(err);
    }
}

// export const checkGoogleCredential = async (req, res, next) => {
//     try {
//         return res.status(200).json({
//             clientId: process.env.GOOGLE_CLIENT_ID,
//             clientSecret: process.env.GOOGLE_CLIENT_SECRET,
//             redirectUri: process.env.GOOGLE_REDIRECT_URI,
//         })
//     }catch(err){
//         next(err);
//     }
// }
import dotenv from "dotenv";
dotenv.config();
import {User} from "../models/user.model.js";
import AuthVerify from "auth-verify";
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { redisConnection as redis } from "../config/redis.js";

const auth = new AuthVerify({});
// import {resendApiKey} from "../../index.js";

auth.otp.sender({
    via: "email",
    service: "api",
    sender: 'noreply@redkalam.com',
    apiService: 'resend',
    apiKey: process.env.RESEND_API_KEY,
});

export const getUserByEmailAndPassword = async (email, password) => {
    try{
        const user = await User.findOne({ email })

        if (!user) {
            return {
                message: 'User not found',
                data: {
                    success: false,
                }
            }
        }

        if(!user.password){
            return {
                message: 'This user registered with Google. Sign in with Google',
                data: {
                    success: false
                }
            }
        }

        const correctPassword = await auth.crypto.verify(password, user.password)

        if (!correctPassword) {
            return {
                message: 'Wrong password',
                data: {
                    success: false,
                }
            }
        }

        user.password = undefined;

        let userPayload = {userId: user._id, username: user.username, email};

        if(user.isBanned){
            userPayload.isBanned = true;
        }

        const userToken = jwt.sign(userPayload, process.env.JWT_SECRET, {
            expiresIn: "20d"
        });

        return {
            message: 'Successfully verified',
            data: {
                success: true,
                userToken
            }
        };
    }catch(err){
        console.log("Error occured on getUserByEmailAndPssword service". err);
        return {
            message: `Internal server error: ${err}`,
            data: {
                success: false
            }
        };
    }
}

export const registerNewUserByEmail = async (username, email, password) => {
    try{
        const userExists = await User.findOne({email})

        if (userExists) {
            return {
                message: 'User already exists',
                data: {
                    success: false
                }
            }
        }

        // Creating OTP and sending it
        await auth.otp.send(email, {
            subject: "Email verification for RedKalam",
            html: code => `
                <center><h3>Email verification for RedKalam</h3></center>
                <p>
                    Hi, ${username}. Thanks for your registration to RedKalam. That's your code:
                    <center><h3>${code}</h3></center>
                </p>
            `
        });

        const hashedPassword = await auth.crypto.hash(password);
        const newUser = new User({username, email, password: hashedPassword, otpCode: auth.otp.code});
        await newUser.save();

        const userToken = jwt.sign({userId: newUser._id, username, email}, process.env.JWT_SECRET, {
            expiresIn: "20d"
        })

        return {
            message: 'User successfully registered',
            data: {
                success: true,
                userToken
            }
        }

    }catch(err){
        console.log("Error occured on registerNewUserByEmail", err);
    }
}

export const verifyUserByOtpCode = async (userId, email, code) => {
    try{
        const user = await User.findOne({email});
        if (!user) {
            return {
                message: 'User not exist',
                data: {
                    success: false
                }
            }
        }

        const validCode = await auth.otp.verify(email, code);
        if (!validCode) {
            return {
                message: 'Invalid OTP Code',
                data: {
                    success: false
                }
            }
        }

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { verified: true },
            { new: true }
        );

        return {
            message: 'Successfully verified',
            data: {
                success: true,
            }
        }
    }catch(err){
        console.log("Error occured on verifyUserByOtpCode", err);
    }
}

export const resendOtpToUserById = async (userId, email) => {
    try{
        const user = await User.findById(userId);

        if(!user){
            return {
                message: 'User not exist',
                data: {
                    success: false
                }
            }
        }

        await auth.otp.send(email, {
            subject: "Email verification for RedKalam",
            html: code => `
                <center><h3>Email verification for RedKalam (resent)</h3></center>
                <p>
                       Your code sent again:
                    <center><h3>${code}</h3></center>
                </p>
            `
        });

        const updateOtpCode = await User.findByIdAndUpdate(userId,
            {otpCode: auth.otp.code},
            {new: true}
        );


        return {
            message: 'Successfully resent',
            data: {
                success: true,
            }
        }
    }catch(err){
        console.log("Error occured resendOtpToUserById()", err);
    }
}

export const passwordResetByEmail = async (email) => {
    try {
        const user = await User.findOne({email});
        if (!user) {
            return {
                message: 'User not exist',
                data: {
                    success: false
                }
            }
        }

        const otpSent = await auth.otp.send(email, {
            subject: "Email verification for reset password by RedKalam",
            html: code => `
                 <center><h3>Email verification for for reset password by RedKalam</h3></center>
                <p>
                       Your code:
                    <center><h3>${code}</h3></center>
                </p>
            `
        })

        if(otpSent){
            user.otpCodeForPasswordChanging = auth.otp.code;
            await user.save();
            return {
                message: 'Otp Code For Password Reset sent to Email',
                data: {
                    success: true
                }
            }
        }

        return {
            message: 'Otp Code For Password Reset not sent to Email',
            data: {
                success: false
            }
        }
    }catch(err){
        console.log("Error occured on reset passwordResetByEmail", err);
    }
}

const RESET_TTL_SECONDS = 10 * 60;
const resetKey = (token) => `reset:password:${crypto.createHash("sha256").update(token).digest("hex")}`;
export const verifyUserByOtpCodeForPasswordChanging = async (email, otpCode) => {
    if (typeof email !== "string" || !["string", "number"].includes(typeof otpCode)) {
            return { message: "Invalid request", data: { success: false } };
        }
    const normalizedEmail = email.trim().toLowerCase();
    
    try {
        const user = await User.findOne({email: normalizedEmail}).select("_id");
        if (!user) {
            return { message: "Invalid OTP Code", data: { success: false } };
        }

        try{
            await auth.otp.verify(email, otpCode);
        }catch {
            return { message: "Invalid OTP Code", data: { success: false } };
        }

        const resetToken = crypto.randomBytes(32).toString("hex");
        await redis.set(resetKey(resetToken), user._id.toString(), "EX", RESET_TTL_SECONDS);

        // user.allowedForPasswordChanging = true;
        // await user.save();

        return {
            message: 'Successfully verified',
            data: {
                success: true,
                passwordResetToken: resetToken
            }
        }

    }catch(err){
        console.log("Error occured on verifyUserByOtpCodeForPasswordChanging()", err);
        return {
            message: 'Error occured while verifying user by OTP code',
            data: {
                success: false
            }
        }
    }
}

export const updatePasswordWithResetToken = async (resetToken, newPassword) => {
    if (typeof resetToken !== "string" || typeof newPassword !== "string" || newPassword.length < 8) {
        return { message: "Invalid request", data: { success: false } };
    }

    try{
        const results = await redis.multi().get(resetKey(resetToken)).del(resetKey(resetToken)).exec();
        const [getErr, userId] = results?.[0] ?? [];
        if (getErr) throw getErr;
        if(!userId){
            return {
                message: 'Reset link expired or already used',
                data: {
                    success: false
                }
            }
        }
        const user = await User.findById(userId);
        if (!user) {
            return {
                message: 'Reset link expired or already used',
                data: {
                    success: false
                }
            }
        }

        user.password = await auth.crypto.hash(newPassword);
        user.otpCodeForPasswordChanging = undefined;
        await user.save();
        return {
            message: 'Password successfully changed',
            data: {
                success: true,
            }
        }
    }catch(err){
        console.log("Error occured on updatePasswordByEmail", err);
        return { 
            message: "Error occurred while changing password", 
            data: { 
                success: false 
            } 
        };
    }
}

export const loginOrRegisterUserWithGoogleData = async (googleData) => {
    try{
        const user = await User.findOne({googleId: googleData.id});
        if (!user) {
            const newUser = new User({
                username: googleData.name,
                email: googleData.email,
                provider: "google",
                googleId: googleData.id,
            });

            await newUser.save();

            const userToken = jwt.sign({userId: newUser._id, username: googleData.name, email: googleData.email}, process.env.JWT_SECRET, {
                expiresIn: "20d"
            });

            return {
                message: 'User successfully registered with google data',
                data: {
                    success: true,
                    userToken
                }
            }
        }

        let tokenPayload = {
            userId: user._id,
            username: user.username,
            email: googleData.email
        };


        if (user.isBanned) {
            tokenPayload.isBanned = true;
        }

        // user.password = undefined;
        const userToken = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
            expiresIn: "20d"
        });

        return {
            message: 'Successfully verified with google data',
            data: {
                success: true,
                userToken
            }
        };
    }catch (err) {
        console.log("Error occured on loginOrRegisterUserWithGoogleData()", err);
        return {
            message: "Error occurred while using google for login or register",
            data: {
                success: false
            }
        }
    }
}
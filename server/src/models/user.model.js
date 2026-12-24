import mongoose from "mongoose";
import { isValidEmail } from "../helpers/email.helper.js";

const UserSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, "Please enter a valid email"],
        unique: true,
        lowercase: true,
        trim: true,
        validate: {
            validator: isValidEmail,
            message: "Please fill a valid email address"
        }
    },
    username: {
        type: String,
        required: [true, 'Username is required'],
    },
    password: {
        type: Object,
        required: false,
    },
    otpCode: {
        type: Number,
        required: false,
    },
    verified: {
        type: Boolean,
        default: false,
    },
    otpCodeForPasswordChanging: {
        type: Number,
        required: false,
        // default: 0,
    },
    // allowedForPasswordChanging: {
    //     type: Boolean,
    //     default: false,
    // },
    provider: {
        type: String,
        enum: ['local', 'google'],
        default: 'local',
    },
    googleId: {
        type: String,
        required: false,
    },
    isBanned: {
        type: Boolean,
        default: false
    }
}, {timestamps: true});

export const User = mongoose.model("User", UserSchema);
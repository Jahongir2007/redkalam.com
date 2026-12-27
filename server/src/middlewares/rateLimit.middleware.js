import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import jwt from "jsonwebtoken";
import { RedisStore } from "rate-limit-redis";
import { redisConnection as redis } from "../config/redis.js";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Who a request is counted against
const byIp = (req) => `ip:${ipKeyGenerator(req.ip)}`; // groups IPv6 addresses by network

// The account being signed in to or emailed, in any letter case, whatever IP the request comes from
const byEmail = (req) => {
    const email = req.body?.email;
    if (typeof email !== "string" || !email.trim()) return byIp(req);
    return `email:${email.trim().toLowerCase().slice(0, 254)}`;
};

// Only after authMiddleware, which has checked the token and set req.user
const byUser = (req) => (req.user?.userId ? `user:${req.user.userId}` : byIp(req));

// For the general limit: a valid token counts against its account, so many people on one IP aren't blocked together
const byAccountOrIp = (req) => {
    const header = req.headers.authorization;
    if (header?.startsWith("Bearer ")) {
        try {
            const { userId, adminId } = jwt.verify(header.slice(7), process.env.JWT_SECRET);
            if (userId) return `user:${userId}`;
            if (adminId) return `admin:${adminId}`;
        } catch {
            // An invalid token is counted by IP; the auth middleware rejects it later
        }
    }
    return byIp(req);
};

const formatWait = (ms) => {
    const minutes = Math.max(1, Math.ceil(ms / MINUTE));
    if (minutes < 90) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
    return `${Math.round(minutes / 60)} hours`;
};

const limiter = ({ name, windowMs, limit, key, message, failedOnly = false, successOnly = false, clearOnSuccess = false }) => {
    const middleware = rateLimit({
        windowMs,
        limit,
        keyGenerator: key,
        skipSuccessfulRequests: failedOnly, // count only answers with status 400 or above
        skipFailedRequests: successOnly, // count only answers below 400
        standardHeaders: "draft-8",
        legacyHeaders: false,
        // Counts live in Redis: they survive restarts and are shared by every server process
        store: new RedisStore({
            sendCommand: (command, ...args) => redis.call(command, ...args),
            prefix: `rl:${name}:`,
        }),
        // JSON like every other answer, so the pages can show the message
        handler: (req, res, next, options) => {
            const wait = formatWait(req.rateLimit.resetTime - Date.now());
            res.status(options.statusCode).json({
                message: typeof message === "function" ? message(wait) : `${message} Try again in ${wait}.`,
                data: {
                    success: false
                }
            });
        },
    });
    if (!clearOnSuccess) return middleware;

    // A successful answer wipes the count, so only failures in a row add up
    return (req, res, next) => {
        res.on("finish", () => {
            if (res.statusCode < 400) middleware.resetKey(key(req));
        });
        return middleware(req, res, next);
    };
};

// Every /api request (index.js): only a flood backstop
export const apiLimiter = limiter({ name: "api", windowMs: MINUTE, limit: 100, key: byAccountOrIp, message: "Too many requests." });

// Password guessing. Per account: 10 failures in a row; signing in clears them.
// Per IP: 300 failures in 15 minutes; a success must not clear it, or an attacker could sign in to their own account to reset it.
const loginEmailLimiter = limiter({ name: "email-login", windowMs: 15 * MINUTE, limit: 10, key: byEmail, clearOnSuccess: true, message: "Too many failed sign-in attempts for this account." });
const loginIpLimiter = limiter({ name: "ip-login", windowMs: 15 * MINUTE, limit: 300, key: byIp, failedOnly: true, message: "Too many failed sign-in attempts." });

// Admin login answers 200 even when it fails, so every attempt counts
const adminLoginByEmailLimit = limiter({ name: "email-admin-login", windowMs: 15 * MINUTE, limit: 10, key: byEmail, message: "Too many sign-in attempts for this account." });
const adminLoginByIpLimit = limiter({ name: "ip-admin-login", windowMs: 15 * MINUTE, limit: 30, key: byIp, message: "Too many sign-in attempts." });

// Everything that sends an email
const registerIpLimiter = limiter({ name: "register", windowMs: HOUR, limit: 100, key: byIp, message: "Too many sign-ups from your network." });
const forgotPasswordByEmailLimit = limiter({ name: "email-forgot-password", windowMs: HOUR, limit: 3, key: byEmail, message: "Too many password reset emails for this address." });
const forgotPasswordByIpLimit = limiter({ name: "ip-forgot-password", windowMs: HOUR, limit: 100, key: byIp, message: "Too many password reset requests." });
const otpResendLimit = limiter({ name: "otp-verification-resend", windowMs: HOUR, limit: 3, key: byUser, message: "Too many new codes requested." });

// Guessing a 6-digit code
const forgotPasswordOtpVerificationLimit = limiter({ name: "forgot-password-otp-verification", windowMs: 15 * MINUTE, limit: 10, key: byEmail, message: "Too many code attempts." });
const otpVerificationLimit = limiter({ name: "otp-verification", windowMs: 15 * MINUTE, limit: 10, key: byUser, message: "Too many code attempts." });

// AI essay grading: each essay is a paid model call. Only essays that were queued count.
const essayEvaluationLimit = limiter({ name: "essay-evaluation", windowMs: DAY, limit: 10, key: byUser, successOnly: true, message: "You have used today's 10 essay checks." });
// No account: per IP, then one ceiling shared by every anonymous visitor, which caps what anonymous grading can cost in a day
const essayEvaluationAnonymouslyLimit = limiter({ name: "anonymous-essay-evaluation", windowMs: HOUR, limit: 10, key: byIp, successOnly: true, message: (wait) => `Free essay checks from your network are used up. Sign up for free to keep going, or try again in ${wait}.` });
const anonymousEssayDailyLimit = limiter({ name: "anonymous-essay-day", windowMs: DAY, limit: 500, key: () => "all", successOnly: true, message: (wait) => `Today's free essay checks are used up. Sign up for free to keep going, or try again in ${wait}.` });

// Called once per route when the routes are set up, never per request: it returns the limiters to run
export const rateLimitFor = (route) => {
    switch (route) {
        case "login": return [loginIpLimiter, loginEmailLimiter];
        case "register": return [registerIpLimiter];
        case "forgotPassword": return [forgotPasswordByIpLimit, forgotPasswordByEmailLimit];
        case "forgotPasswordOtpVerification": return [forgotPasswordOtpVerificationLimit];
        case "otpVerification": return [otpVerificationLimit]; // after authMiddleware
        case "otpVerificationResend": return [otpResendLimit]; // after authMiddleware
        case "adminLogin": return [adminLoginByIpLimit, adminLoginByEmailLimit];
        case "essayEvaluation": return [essayEvaluationLimit]; // after authMiddleware
        case "essayEvaluationAnonymously": return [essayEvaluationAnonymouslyLimit, anonymousEssayDailyLimit];
        default: throw new Error(`No rate limit named "${route}"`); // a typo stops the server at startup
    }
};
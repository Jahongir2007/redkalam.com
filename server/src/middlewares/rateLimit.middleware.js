import express from "express";
import { rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { redisConnection as redis } from "../config/redis.js";

const loginEmailLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    keyGenerator: (req) => String(req.body?.email),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand: (command, ...args) => redis.call(command, ...args),
        prefix: `rl:email-login:`
    })
});

const loginIpLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    keyGenerator: (req) => String(req?.ip),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand: (command, ...args) => redis.call(command, ...args),
        prefix: `rl:ip-login:`
    })
});

const registerIpLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 100,
    keyGenerator: (req) => String(req.ip),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand: (command, ...args) => redis.call(command, ...args),
        prefix: `rl:register:`
    })
});

const forgotPasswordByEmailLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 3,
    keyGenerator: (req) => String(req.body?.email),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand: (command, ...args) => redis.call(command, ...args),
        prefix: `rl:email-forgot-password:`
    })
});

const forgotPasswordByIpLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 100,
    keyGenerator: (req) => String(req.ip),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand: (command, ...args) => redis.call(command, ...args),
        prefix: `rl:ip-forgot-password:`
    })
});

const forgotPasswordOtpVerificationLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    keyGenerator: (req) => String(req.body?.email),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand: (command, ...args) => redis.call(command, ...args),
        prefix: `rl:forgot-password-otp-verification:`
    })
});

const forgotPasswordOtpVerificationResendLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 3,
    keyGenerator: (req) => String(req.body?.email),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand: (command, ...args) => redis.call(command, ...args),
        prefix: `rl:forgot-password-otp-verification-resend:`
    })
});

const adminLoginByEmailLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    keyGenerator: (req) => String(req.body?.email),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand: (command, ...args) => redis.call(command, ...args),
        prefix: `rl:email-admin-login:`
    })
});

const adminLoginByIpLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    keyGenerator: (req) => String(req.ip),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand: (command, ...args) => redis.call(command, ...args),
        prefix: `rl:ip-admin-login:`
    })
});

const essayEvaluationByEmailLimit = rateLimit({
    windowMs: 24 * 60 * 60 * 1000,
    limit: 10,
    keyGenerator: (req) => String(req.body?.email),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand: (command, ...args) => redis.call(command, ...args),
        prefix: `rl:email-essay-evaluation:`
    })
});

const essayEvaluationAnonymouslyLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    keyGenerator: (req) => String(req.ip),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new RedisStore({
        sendCommand: (command, ...args) => redis.call(command, ...args),
        prefix: `rl:anonymous-essay-evaluation:`
    })
});

export const rateLimitFor = (route) => (req, res, next) => {
    try{
        switch(route){
            case "login": return [loginIpLimiter, loginEmailLimiter];
            case "register": return [registerIpLimiter];
            case "forgotPassword": return [forgotPasswordByIpLimit, forgotPasswordByEmailLimit];
            case "forgotPasswordOtpVerification": return [forgotPasswordByIpLimit, forgotPasswordByEmailLimit];
            case "forgotPasswordOtpVerificationResend": return [forgotPasswordOtpVerificationResendLimit];
            case "adminLogin": return[adminLoginByIpLimit, adminLoginByEmailLimit];
            case "essayEvaluation": return [essayEvaluationByEmailLimit];
            case "essayEvaluationAnonymously": return [essayEvaluationAnonymouslyLimit]; 
        }
    }catch(err){
        next(err);
    }
}
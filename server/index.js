import dotenv from "dotenv";
import path from "path";

dotenv.config({
    path: path.resolve("server/.env")
});

import express from "express";
import cors from "cors";
import morgan from "morgan";
import { apiLimiter } from "./src/middlewares/rateLimit.middleware.js";
import {dbConnection} from "./src/config/db.js";
import {errorHandler} from "./src/middlewares/error.middleware.js";
import authRouter from "./src/routes/auth.routes.js";
import AuthVerify from "auth-verify";
import Anthropic from "@anthropic-ai/sdk";
import userRouter from "./src/routes/user.routes.js";
import {Server} from "socket.io";
import {subscriber} from "./src/config/redispubsub.js";
import adminRouter from "./src/routes/admin.routes.js";

// ANALYTICS OFF: analytics is turned off for now. To turn it back on, search the code for "ANALYTICS OFF".
// import { startAnalyticsSessionCleanupScheduler } from "./src/scheduler/analyticssessioncleanup.scheduler.js";
// import "./src/workers/analyticssessioncleanup.worker.js";
// import "./src/workers/analytics.worker.js";
import cookieParser from "cookie-parser";
import metrics from "./src/services/metrics.service.js";
import { metricsMiddleware } from "./src/middlewares/metrics.middleware.js";
import jwt from "jsonwebtoken";
import {publisher} from "./src/config/redispubsub.js";

const app = express();

const PORT = process.env.PORT || 3000;

export const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

dbConnection();

app.set("trust proxy", Number.parseInt(process.env.TRUST_PROXY_HOPS ?? "0", 10) || 0);

// app.use(cors());
app.use(
    cors({
        origin: "http://localhost:5173",
        credentials: true,
    })
);
app.use(cookieParser());
app.use(metricsMiddleware);
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api', apiLimiter);

const auth = new AuthVerify({})

app.get('/', (req, res) => {
    res.json({"Working": true});
});

app.use('/api/auth', authRouter);
app.use('/api/user', userRouter);
app.use('/api/admin', adminRouter);

app.use(errorHandler);

const server = app.listen(PORT, () => console.log(`Listening on port ${PORT}`));


// https://redkalam.com
// http://localhost:3000
// http://localhost:5173
const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173",
        methods: ["GET", "POST"],
        credentials: true
    }
});

const userRoom = (userId) => `user:${userId}`;
const anonymousRoom = (roomToken) => `anon:${roomToken}`;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if(!token) return next();

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded.userId) return next(new Error("Unauthorized"));
        socket.data.userId = String(decoded.userId);
        next();
    } catch {
        next(new Error("Unauthorized"));
    }
});

io.on("connection", (socket) => {
    metrics.connectionOpened();
    socket.on("disconnect", () => metrics.connectionClosed());

    if (socket.data.userId) {
        socket.join(userRoom(socket.data.userId));
    }

    socket.on("join-anonymous", async (roomToken) => {
        if (typeof roomToken === "string" && UUID_RE.test(roomToken)) {
            socket.join(anonymousRoom(roomToken));
        }

        try{
            const saved = await publisher.get(`anon-result:${roomToken}`);
            if (saved) {
                const d = JSON.parse(saved);
                socket.emit("essay-completed", { essayId: d.essayId, result: d.result });
            }
        }catch(err){
            console.error("join-anonymous: could not read saved result:", err.message);
        }
    });
});

subscriber.subscribe("essay-completed");

subscriber.on("message", (channel, message) => {
    if (channel !== "essay-completed") return;

    let data;
    try {
        data = JSON.parse(message);
    } catch {
        return console.error("Invalid essay-completed message");
    }

    const room = data.anonymous ? anonymousRoom(data.userId) : userRoom(data.userId);
    io.to(room).emit("essay-completed", { essayId: data.essayId, result: data.result });
});

// console.log(process.env.JWT_SECRET ?? "undefined");
console.log("GOOGLE_CLIENT_ID:", process.env.GOOGLE_CLIENT_ID);
console.log("GOOGLE_CLIENT_SECRET:", process.env.GOOGLE_CLIENT_SECRET ? "OK" : "MISSING");
console.log("GOOGLE_REDIRECT_URI:", process.env.GOOGLE_REDIRECT_URI);

export const google = auth.oauth.google({
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirectUri: process.env.GOOGLE_REDIRECT_URI
});

export const resendApiKey = process.env.RESEND_API_KEY;

// Application startup
const startServer = async () => {
    try {
        // 1. Connect MongoDB
        await dbConnection();

        // ANALYTICS OFF
        // // 2. Start BullMQ scheduler
        // await startAnalyticsSessionCleanupScheduler();
        //
        // console.log("Analytics session scheduler initialized");

        console.log("Application initialized successfully");

    } catch (error) {
        console.error("Application startup failed:", error);

        process.exit(1);
    }
};

startServer();
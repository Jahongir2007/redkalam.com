import { Queue } from "bullmq";
import { redisConnection } from "../config/redis.js";

export const analyticsSessionCleanupQueue = new Queue(
  "analytics-session-cleanup",
  {
    connection: redisConnection,
  }
);
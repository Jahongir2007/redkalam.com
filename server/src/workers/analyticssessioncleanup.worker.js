import { Worker } from "bullmq";
import { redisConnection } from "../config/redis.js";
import { AnalyticsSession } from "../models/analyticssession.model.js";

const analyticsSessionCleanupWorker = new Worker(
  "analytics-session-cleanup",
  async (job) => {
    console.log("Running analytics session cleanup...");
    console.log(
        `Running analytics session cleanup. Job: ${job.id}`
    );

    const expirationTime = new Date(
      Date.now() - 30 * 60 * 1000
    );

    const result = await AnalyticsSession.updateMany(
      {
        isActive: true,
        lastActivityAt: {
          $lt: expirationTime,
        },
      },
      [
        {
          $set: {
            isActive: false,

            endedAt: "$lastActivityAt",

            durationSeconds: {
              $floor: {
                $divide: [
                  {
                    $subtract: [
                      "$lastActivityAt",
                      "$startedAt",
                    ],
                  },
                  1000,
                ],
              },
            },
          },
        },
      ],
      {
        updatePipeline: true,
      }
    );

    console.log(
      `Closed ${result.modifiedCount} expired analytics sessions`
    );

    return {
      closedSessions: result.modifiedCount,
    };
  },
  {
    connection: redisConnection,
    concurrency: 1,
  }
);

analyticsSessionCleanupWorker.on("completed", (job, result) => {
  console.log(
    `Session cleanup completed: ${result.closedSessions} sessions closed`
  );
});

analyticsSessionCleanupWorker.on("failed", (job, err) => {
  console.error(
    `Session cleanup failed: ${err.message}`
  );
});
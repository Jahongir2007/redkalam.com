import { analyticsSessionCleanupQueue } from "../queues/analyticssessioncleanup.queue.js";

export const startAnalyticsSessionCleanupScheduler = async () => {
  await analyticsSessionCleanupQueue.upsertJobScheduler(
    "close-expired-analytics-sessions",
    {
      every: 5 * 60 * 1000, // every 5 minutes
    },
    {
      name: "close-expired-analytics-sessions",
      data: {},
    }
  );

  console.log("Analytics session cleanup scheduler started");
};
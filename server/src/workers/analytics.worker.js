import { Worker } from "bullmq";
import { AnalyticsEvent } from "../models/analyticsevent.model.js";
import { redisConnection } from "../config/redis.js";

const BATCH_SIZE = 100;
const FLUSH_INTERVAL = 1000; // 1 second

let eventBuffer = [];
let flushTimer = null;
let flushing = false;

const flushEvents = async () => {
  if (flushing || eventBuffer.length === 0) {
    return;
  }

  flushing = true;

  // Take the current batch.
  // New events can continue entering the buffer.
  const batch = eventBuffer.splice(0, BATCH_SIZE);

  const startedAt = Date.now();

  console.log(
    `[AnalyticsWorker] Starting flush | batch=${batch.length} | remaining=${eventBuffer.length}`
  );

  try {
    await AnalyticsEvent.bulkWrite(
      batch.map((event) => ({
        insertOne: {
          document: {
            event: event.event,
            userId: event.userId,
            sessionId: event.sessionId,
            testType: event.testType,
            testId: event.testId,
            metadata: event.metadata,
            createdAt: event.createdAt,
          },
        },
      })),
      {
        ordered: false,
      }
    );

    console.log(
      `[AnalyticsWorker] Flush successful | inserted=${batch.length} | duration=${Date.now() - startedAt}ms | remaining=${eventBuffer.length}`
    );

    // console.log(`Inserted ${batch.length} analytics events`);
  } catch (error) {
    // console.error("Analytics bulk insert failed:", error);
    console.error(
      `[AnalyticsWorker] Bulk insert failed | batch=${batch.length} | error=${error.message}`,
      error
    );

    // Put failed events back into the buffer
    eventBuffer.unshift(...batch);

    console.log(
      `[AnalyticsWorker] Batch restored to buffer | bufferSize=${eventBuffer.length}`
    );
  } finally {
    flushing = false;
  }
};

const scheduleFlush = () => {
  if (flushTimer) {
    return;
  }

  flushTimer = setTimeout(async () => {
    flushTimer = null;

    await flushEvents();

    if (eventBuffer.length > 0) {
      scheduleFlush();
    }
  }, FLUSH_INTERVAL);
};

const analyticsWorker = new Worker(
  "analytics",
  async (job) => {
    console.log(
      `[AnalyticsWorker] Job received | id=${job.id} | event=${job.data.event}`
    );

    console.log("[AnalyticsWorker] Job data:", job.data);

    console.log(
      "[AnalyticsWorker] userId:",
      job.data.userId,
      "type:",
      typeof job.data.userId
    );

    eventBuffer.push({
      event: job.data.event,
      userId: job.data.userId,
      sessionId: job.data.sessionId,
      testType: job.data.testType,
      testId: job.data.testId,
      metadata: job.data.metadata,
      createdAt: new Date(),
    });

    console.log(
      `[AnalyticsWorker] Event buffered | jobId=${job.id} | bufferSize=${eventBuffer.length}`
    );

    // Flush immediately when batch reaches the limit
    if (eventBuffer.length >= BATCH_SIZE) {
        console.log(
            `[AnalyticsWorker] Batch size reached | bufferSize=${eventBuffer.length}`
        );

      await flushEvents();
    }

    // Also flush periodically when traffic is low
    scheduleFlush();
  },
  {
    connection: redisConnection,

    // Start smaller initially with batching
    concurrency: 20,
  }
);

analyticsWorker.on("ready", () => {
  console.log("[AnalyticsWorker] Worker is ready");
});

analyticsWorker.on("active", (job) => {
  console.log(
    `[AnalyticsWorker] Job active | id=${job.id} | name=${job.name}`
  );
});

analyticsWorker.on("completed", (job) => {
  console.log(`Analytics job ${job.id} processed`);
});

analyticsWorker.on("failed", (job, error) => {
  console.error(
    `Analytics job ${job?.id} failed:`,
    error
  );
});

analyticsWorker.on("error", (error) => {
  console.error(
    `[AnalyticsWorker] Worker error | error=${error.message}`,
    error
  );
});

analyticsWorker.on("stalled", (jobId) => {
  console.warn(
    `[AnalyticsWorker] Job stalled | id=${jobId}`
  );
});
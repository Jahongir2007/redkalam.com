import { analyticsQueue } from "../queues/analytics.queue.js";
import { AnalyticsEvent } from "../models/analyticsevent.model.js";
import { ReadingTestResult } from "../models/readingtestresult.model.js";
import { ListeningTestResult } from "../models/listeningtestresult.model.js";
import { Essay } from "../models/essay.model.js";

export const trackEvent = ({
    req,
    event,
    testType,
    testId,
    metadata,
}) => {
    return analyticsQueue.add("track-event", {
        event,
        userId: req?.user?.userId ?? null,
        sessionId: req.analyticsSessionId ?? null,
        testType,
        testId: testId?.toString(),
        metadata,
    });
};

export const getDateRange = (range) => {
    const endDate = new Date();

    let startDate;

    switch (range) {
        case "24h":
            startDate = new Date(endDate);
            startDate.setHours(startDate.getHours() - 24);
            break;

        case "7d":
            startDate = new Date(endDate);
            startDate.setDate(startDate.getDate() - 7);
            break;

        case "30d":
            startDate = new Date(endDate);
            startDate.setDate(startDate.getDate() - 30);
            break;

        case "90d":
            startDate = new Date(endDate);
            startDate.setDate(startDate.getDate() - 90);
            break;

        case "all":
            startDate = new Date(0);
            break;

        default:
            startDate = new Date(endDate);
            startDate.setDate(startDate.getDate() - 7);
    }

    const days = Math.ceil(
        (endDate - startDate) / (1000 * 60 * 60 * 24)
    );

    const previousEndDate = new Date(startDate);
    const previousStartDate = new Date(previousEndDate);
    previousStartDate.setDate(
        previousStartDate.getDate() - days
    );

    console.log("startDate:", startDate);
    console.log("endDate:", endDate);

    return {
        startDate,
        endDate,
        previousStartDate,
        previousEndDate,
    };
};

export const getUserMetrics = async (startDate, endDate) => {
  const activeUsersResult = await AnalyticsEvent.aggregate([
    {
      $match: {
        createdAt: {
          $gte: startDate,
          $lt: endDate,
        },
        userId: { $ne: null },
      },
    },
    {
      $group: {
        _id: "$userId",
      },
    },
    {
      $count: "count",
    },
  ]);

  const activeUsers =
    activeUsersResult[0]?.count ?? 0;

  const dailyResult = await AnalyticsEvent.aggregate([
    {
      $match: {
        createdAt: {
          $gte: startDate,
          $lt: endDate,
        },
        userId: { $ne: null },
      },
    },
    {
      $group: {
        _id: {
          day: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
            },
          },
          userId: "$userId",
        },
      },
    },
    {
      $group: {
        _id: "$_id.day",
        users: { $sum: 1 },
      },
    },
  ]);

  const averageDailyActiveUsers =
    dailyResult.length === 0
      ? 0
      : dailyResult.reduce(
          (sum, item) => sum + item.users,
          0
        ) / dailyResult.length;

  return {
    activeUsers,
    averageDailyActiveUsers,
  };
}

export const getAverageSessionDuration = async (range) => {
    const dateRanges = getDateRange(range);
    const result = await AnalyticsEvent.aggregate([
        {
            $match: {
                event: {
                    $in: [
                        "test_started",
                        "test_completed",
                    ],
                },

                createdAt: {
                    $gte: dateRanges?.startDate,
                    $lt: dateRanges?.endDate,
                },
            },
        },

        {
            $group: {
                _id: {
                    sessionId: "$sessionId",
                    testType: "$testType",
                    testId: "$testId",
                },

                startedAt: {
                    $min: {
                        $cond: [
                            {
                                $eq: [
                                    "$event",
                                    "test_started",
                                ],
                            },
                            "$createdAt",
                            null,
                        ],
                    },
                },

                completedAt: {
                    $max: {
                        $cond: [
                            {
                                $eq: [
                                    "$event",
                                    "test_completed",
                                ],
                            },
                            "$createdAt",
                            null,
                        ],
                    },
                },
            },
        },

        {
            $match: {
                startedAt: {
                    $ne: null,
                },

                completedAt: {
                    $ne: null,
                },
            },
        },

        {
            $project: {
                testType: 1,

                durationSeconds: {
                    $divide: [
                        {
                            $subtract: [
                                "$completedAt",
                                "$startedAt",
                            ],
                        },
                        1000,
                    ],
                },
            },
        },

        {
            $group: {
                _id: null,

                averageDurationSeconds: {
                    $avg: "$durationSeconds",
                },

                totalCompletedTests: {
                    $sum: 1,
                },
            },
        }
    ]);

    const seconds = Math.round(
        result[0]?.averageDurationSeconds ?? 0
    );

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    const formatted = `${minutes}m ${remainingSeconds}s`;

    return {
        averageDurationSeconds: seconds,
        averageDurationFormatted: formatted
    };
}

export const getTestCompletionRate = async (range) => {
    const dateRanges = getDateRange(range);
    let result = await AnalyticsEvent.aggregate([
        {
            $match: {
                event: {
                    $in: [
                        "test_started",
                        "test_completed",
                    ],
                },
                createdAt: {
                    $gte: dateRanges?.startDate,
                    $lt: dateRanges?.endDate,
                },
            },
        },

        {
            $group: {
                _id: "$sessionId",

                started: {
                    $max: {
                        $cond: [
                            { $eq: ["$event", "test_started"] },
                            1,
                            0,
                        ],
                    },
                },

                completed: {
                    $max: {
                        $cond: [
                            { $eq: ["$event", "test_completed"] },
                            1,
                            0,
                        ],
                    },
                },
            },
        },

        {
            $group: {
                _id: null,

                totalStarted: {
                    $sum: "$started",
                },

                totalCompleted: {
                    $sum: "$completed",
                },
            },
        },

        {
            $project: {
                _id: 0,

                totalStarted: 1,
                totalCompleted: 1,

                completionRate: {
                    $cond: [
                        { $eq: ["$totalStarted", 0] },
                        0,
                        {
                            $multiply: [
                                {
                                    $divide: [
                                        "$totalCompleted",
                                        "$totalStarted",
                                    ],
                                },
                                100,
                            ],
                        },
                    ],
                },
            },
        },
    ]);

    if(result.length === 0){
        result = [{
            totalStarted: 0, 
            totalCompleted: 0, 
            completionRate: 0
        }]
    }

    return result;
}

export const getAverageIELTSBandScores = async (range) => {
    const dateRanges = getDateRange(range);

    const [readingResult] = await ReadingTestResult.aggregate([
        {
            $match: {
                bandScore: { $exists: true, $ne: null },
                createdAt: {
                    $gte: dateRanges.startDate,
                    $lt: dateRanges.endDate,
                },
            },
        },
        {
            $group: {
                _id: null,
                averageBandScore: { $avg: "$bandScore" },
                totalTests: { $sum: 1 },
            },
        },
    ]);

    const [listeningResult] = await ListeningTestResult.aggregate([
        {
            $match: {
                bandScore: { $exists: true, $ne: null },
                createdAt: {
                    $gte: dateRanges.startDate,
                    $lt: dateRanges.endDate,
                },
            },
        },
        {
            $group: {
                _id: null,
                averageBandScore: { $avg: "$bandScore" },
                totalTests: { $sum: 1 },
            },
        },
    ]);

    const [writingResult] = await Essay.aggregate([
        {
            $match: {
                "result.overall": {
                    $exists: true,
                    $ne: null,
                },
                createdAt: {
                    $gte: dateRanges.startDate,
                    $lt: dateRanges.endDate,
                },
            },
        },
        {
            $group: {
                _id: null,
                averageBandScore: {
                    $avg: "$result.overall",
                },
                totalTests: {
                    $sum: 1,
                },
            },
        },
    ]);

    const readingAverage = readingResult?.averageBandScore ?? 0;
    const listeningAverage = listeningResult?.averageBandScore ?? 0;
    const writingAverage = writingResult?.averageBandScore ?? 0;

    const readingTests = readingResult?.totalTests ?? 0;
    const listeningTests = listeningResult?.totalTests ?? 0;
    const writingTests = writingResult?.totalTests ?? 0;

    const totalTests =
        readingTests +
        listeningTests +
        writingTests;

    const overallAverageResult =
        totalTests > 0
            ? (
                (readingAverage * readingTests) +
                (listeningAverage * listeningTests) +
                (writingAverage * writingTests)
            ) / totalTests
            : 0;

    return {
        readingResult: {
            averageBandScore: readingAverage,
            totalTests: readingTests,
        },

        listeningResult: {
            averageBandScore: listeningAverage,
            totalTests: listeningTests,
        },

        writingResult: {
            averageBandScore: writingAverage,
            totalTests: writingTests,
        },

        overallAverageResult,
    };
};

export const formatUptime = (seconds) => {
    const days = Math.floor(seconds / 86400);
    seconds %= 86400;

    const hours = Math.floor(seconds / 3600);
    seconds %= 3600;

    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${days}d ${hours}h ${minutes}m ${secs}s`;
}
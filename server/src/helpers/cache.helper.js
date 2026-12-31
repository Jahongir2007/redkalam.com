import { redisConnection } from "../config/redis.js";

const redis = redisConnection;

const clearCache = async (...patterns) => {
    for (const match of patterns) {
        for await (const keys of redis.scanStream({ match, count: 100 })) {
            if (keys.length) await redis.unlink(...keys);
        }
    }
};

export const clearTestCaches = async (kind) => {
    try {
        await clearCache(`user:${kind}:tests:*`, `${kind}:test:solve:*`, `admin:${kind}:tests:*`, "admin:dashboard");
    } catch (err) {
        console.error(`Could not clear the ${kind} test caches`, err);
    }
};
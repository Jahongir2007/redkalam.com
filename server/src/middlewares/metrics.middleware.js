import metrics from "../services/metrics.service.js";

export const metricsMiddleware = (req, res, next) => {
    const start = process.hrtime.bigint();

    res.on("finish", () => {
        const end = process.hrtime.bigint();

        const duration =
            Number(end - start) / 1_000_000;

        metrics.recordRequest(
            duration,
            res.statusCode
        );
    });

    next();
};
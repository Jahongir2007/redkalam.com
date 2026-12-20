import { formatUptime } from "../helpers/analyticsevent.helper.js";

class MetricsService {
    totalRequests = 0;
    failedRequests = 0;
    responseTimes = [];

    activeConnections = 0;

    recordRequest(duration, statusCode) {
        this.totalRequests++;

        if (statusCode >= 400) {
            this.failedRequests++;
        }

        this.responseTimes.push(duration);

        // Prevent memory from growing forever
        if (this.responseTimes.length > 10000) {
            this.responseTimes.shift();
        }
    }

    connectionOpened() {
        this.activeConnections++;
    }

    connectionClosed() {
        this.activeConnections = Math.max(
            0,
            this.activeConnections - 1
        );
    }

    getMetrics() {
        const total = this.totalRequests;

        const errorRate =
            total === 0
                ? 0
                : (this.failedRequests / total) * 100;

        const averageResponseTime =
            this.responseTimes.length === 0
                ? 0
                : this.responseTimes.reduce(
                    (sum, time) => sum + time,
                    0
                ) / this.responseTimes.length;

        return {
            uptime: formatUptime(process.uptime()),

            requests: {
                total: total,
                failed: this.failedRequests,
                errorRate: Number(errorRate.toFixed(2))
            },

            responseTime: {
                average: Number(
                    averageResponseTime.toFixed(2)
                )
            },

            activeConnections: this.activeConnections
        };
    }
}

export default new MetricsService();
import { AnalyticsSession } from "../models/analyticssession.model.js";

export const analyticsSessionMiddleware = async (
    req,
    res,
    next
) => {
    try {
        console.log("[AnalyticsMiddleware] cookies:", req.cookies);
        console.log(
            "[AnalyticsMiddleware] analytics_session_id:",
            req.cookies?.analytics_session_id
        );

        const sessionId =
            req.cookies?.analytics_session_id;

        if (!sessionId) {
            return next();
        }

        const session =
            await AnalyticsSession.findOne({
                sessionId,
                isActive: true,
            });

        if (!session) {
            return next();
        }

        req.analyticsSession = session;
        req.analyticsSessionId = session.sessionId;
        req.anonymousId = session.anonymousId;

        next();
    } catch (error) {
        console.error(
            "Analytics session error:",
            error
        );

        next();
    }
};
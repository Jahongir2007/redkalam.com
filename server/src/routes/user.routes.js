import express from "express";

import {authMiddleware} from "../middlewares/auth.middleware.js";
// ANALYTICS OFF: the real middleware is turned off; this stand-in just continues, so the routes below stay unchanged
// import { analyticsSessionMiddleware } from "../middlewares/session.middleware.js";
const analyticsSessionMiddleware = (req, res, next) => next();
import {
    essayEvaluation,
    getUserEssay,
    getEssayFeedbackById,
    getUserIELTSScoreData,
    getLeaderBoard, 
    getEssayFeedbackPDFFile, 
    anonymousEssayEvaluation,
    getReadingTests,
    startSolvingReadingTest,
    checkUserReadingTestAnswers,
    getUserReadingTestResults,
    searchReadingTest,
    getListeningTests,
    startSolvingListeningTest,
    checkUserListeningTestAnswer,
    getUserListeningTestResults,
    searchListeningTests,
    userSolvedReadingTestFeedback,
    userSolvedListeningTestFeedback,
    // initializeAnalyticsSession // ANALYTICS OFF
} from "../controllers/user.controller.js";
import { rateLimitFor } from "../middlewares/rateLimit.middleware.js";

const router = express.Router();

router.post('/essay/evaluate', authMiddleware, rateLimitFor("essayEvaluation"), analyticsSessionMiddleware, essayEvaluation);
router.get('/essay', authMiddleware, analyticsSessionMiddleware, getUserEssay);
router.get('/essay/feedback/:id', authMiddleware, analyticsSessionMiddleware, getEssayFeedbackById);
router.get('/progress', authMiddleware, analyticsSessionMiddleware, getUserIELTSScoreData);
router.get('/leaderboard', authMiddleware, analyticsSessionMiddleware, getLeaderBoard);
router.get('/essay/feedback/:id/download/pdf', authMiddleware, analyticsSessionMiddleware, getEssayFeedbackPDFFile);
router.post('/essay/anonymous/evaluate', rateLimitFor("essayEvaluationAnonymously"), anonymousEssayEvaluation);
router.get('/reading/tests', authMiddleware, analyticsSessionMiddleware, getReadingTests);
router.get('/reading/test/solve/:id', authMiddleware, analyticsSessionMiddleware, startSolvingReadingTest);
router.post('/reading/test/solve/:id', authMiddleware, analyticsSessionMiddleware, checkUserReadingTestAnswers);
router.get('/reading/tests/results', authMiddleware, analyticsSessionMiddleware, getUserReadingTestResults);
router.get('/reading/tests/search', authMiddleware, analyticsSessionMiddleware, searchReadingTest);
router.get('/listening/tests', authMiddleware, analyticsSessionMiddleware, getListeningTests);
router.get('/listening/test/solve/:id', authMiddleware, analyticsSessionMiddleware, startSolvingListeningTest);
router.post('/listening/test/solve/:id', authMiddleware, analyticsSessionMiddleware, checkUserListeningTestAnswer);
router.get('/listening/tests/results', authMiddleware, analyticsSessionMiddleware, getUserListeningTestResults);
router.get('/listening/tests/search', authMiddleware, analyticsSessionMiddleware, searchListeningTests);
router.get('/reading/test/feedback/:id', authMiddleware, analyticsSessionMiddleware, userSolvedReadingTestFeedback);
router.get('/listening/test/feedback/:id', authMiddleware, analyticsSessionMiddleware, userSolvedListeningTestFeedback);
// ANALYTICS OFF
// router.get("/analytics/session", authMiddleware, initializeAnalyticsSession);

export default router;
import express from 'express';

import {adminAuthMiddleware} from "../middlewares/auth.middleware.js";
import {getAdminDashboard, 
    // registerAdmin,
    loginAdmin, 
    refreshAdminToken, 
    saveReadingTest, 
    getReadingTests, 
    searchReadingTests, 
    updateReadingTest, 
    getUpdatingReadingTest, 
    publishReadingTest, 
    publishEditedReadingTest, 
    saveDraftListeningTest, 
    getListeningTests, 
    searchListeningTests,
    publishListeningTest,
    publishEditedListeningTest,
    saveEditedListeningTestDraft,
    getUpdatingListeningTest,
    deleteReadingTest,
    deleteListeningTest,
    getUserStats,
    toggleUserStatus,
    searchUsers,
    getAdminStats,
    createNewAdmin,
    toggleInactivationAdmin,
    softDeleteAdmin,
    searchAdmins,
    // getAnalyticsStats, // ANALYTICS OFF
    // getActivityLogs, // ACTIVITY LOGS OFF
    // searchActivityLogs, // ACTIVITY LOGS OFF
    getReadingTestPreview,
    getListeningTestPreview
} from "../controllers/admin.controller.js";
import {
    requirePermission
} from "../middlewares/admin.middleware.js"
import { rateLimitFor } from '../middlewares/rateLimit.middleware.js';

const router = express.Router();

router.get('/dashboard', adminAuthMiddleware, getAdminDashboard);
// router.post('/register', registerAdmin);
router.post('/login', rateLimitFor("adminLogin"), loginAdmin);
router.post('/token/refresh', adminAuthMiddleware, refreshAdminToken);
router.post('/reading/tests/save', adminAuthMiddleware, requirePermission("tests:edit"), saveReadingTest);
router.get('/reading/tests', adminAuthMiddleware, getReadingTests);
router.get('/reading/tests/search', adminAuthMiddleware, searchReadingTests);
router.post('/reading/tests/edit/:id', adminAuthMiddleware, getUpdatingReadingTest);
router.post('/reading/test/edit/save/draft/:id', adminAuthMiddleware, requirePermission("tests:edit"), updateReadingTest);
router.post('/reading/tests/publish', adminAuthMiddleware, requirePermission("tests:edit"), publishReadingTest);
router.post('/reading/test/edit/publish/:id', adminAuthMiddleware, requirePermission("tests:edit"), publishEditedReadingTest);
router.post('/listening/tests/save', adminAuthMiddleware, requirePermission("tests:edit"), saveDraftListeningTest);
router.get('/listening/tests', adminAuthMiddleware, getListeningTests);
router.get('/listening/tests/search', adminAuthMiddleware, searchListeningTests);
router.post('/listening/tests/publish', adminAuthMiddleware, requirePermission("tests:edit"), publishListeningTest);
router.post('/listening/test/edit/publish/:id', adminAuthMiddleware, requirePermission("tests:edit"), publishEditedListeningTest);
router.post('/listening/test/edit/save/draft/:id', adminAuthMiddleware, requirePermission("tests:edit"), saveEditedListeningTestDraft);
router.post('/listening/tests/edit/:id', adminAuthMiddleware, requirePermission("tests:edit"), getUpdatingListeningTest);
router.delete('/reading/tests/:id', adminAuthMiddleware, requirePermission("tests:edit"), deleteReadingTest);
router.delete('/listening/tests/:id', adminAuthMiddleware, requirePermission("tests:edit"), deleteListeningTest);
router.get('/users', adminAuthMiddleware, requirePermission("people:manage"), getUserStats);
router.patch('/users/:id/status', adminAuthMiddleware, requirePermission("people:manage"), toggleUserStatus);
router.get('/users/search', adminAuthMiddleware, requirePermission("people:manage"), searchUsers);
router.get('/admins', adminAuthMiddleware, requirePermission("people:manage"), getAdminStats);
router.post('/admins', adminAuthMiddleware, requirePermission("people:manage"), createNewAdmin);
router.patch('/admin/activation/:id', adminAuthMiddleware, requirePermission("admins:toggle"), toggleInactivationAdmin);
router.delete('/admin/:id', adminAuthMiddleware, requirePermission("people:manage"), softDeleteAdmin);
router.get('/admins/search', adminAuthMiddleware, requirePermission("people:manage"), searchAdmins);
// ANALYTICS OFF
// router.get('/analytics', adminAuthMiddleware, requirePermission("people:manage"), getAnalyticsStats);
// ACTIVITY LOGS OFF
// router.get('/logs', adminAuthMiddleware, requirePermission("people:manage"), getActivityLogs);
// router.get('/logs/search', adminAuthMiddleware, requirePermission("people:manage"), searchActivityLogs);
router.get('/reading/test/preview/:id', adminAuthMiddleware, getReadingTestPreview);
router.get('/listening/test/preview/:id', adminAuthMiddleware, getListeningTestPreview);

export default router;
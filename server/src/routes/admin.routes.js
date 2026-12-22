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
    getAnalyticsStats,
    getActivityLogs,
    searchActivityLogs,
    getReadingTestPreview,
    getListeningTestPreview
} from "../controllers/admin.controller.js";
import {
    checkAdminActive,
    requireRole
} from "../middlewares/admin.middleware.js"

const router = express.Router();

router.get('/dashboard', adminAuthMiddleware, getAdminDashboard);
// router.post('/register', registerAdmin);
router.post('/login', loginAdmin);
router.post('/token/refresh', adminAuthMiddleware, refreshAdminToken);
router.post('/reading/tests/save', adminAuthMiddleware, saveReadingTest);
router.get('/reading/tests', adminAuthMiddleware, getReadingTests);
router.get('/reading/tests/search', adminAuthMiddleware, searchReadingTests);
router.post('/reading/tests/edit/:id', adminAuthMiddleware, getUpdatingReadingTest);
router.post('/reading/test/edit/save/draft/:id', adminAuthMiddleware, requireRole, checkAdminActive, updateReadingTest);
router.post('/reading/tests/publish', adminAuthMiddleware, requireRole, checkAdminActive, publishReadingTest);
router.post('/reading/test/edit/publish/:id', adminAuthMiddleware, requireRole, checkAdminActive, publishEditedReadingTest);
router.post('/listening/tests/save', adminAuthMiddleware, requireRole, checkAdminActive, saveDraftListeningTest);
router.get('/listening/tests', adminAuthMiddleware, getListeningTests);
router.get('/listening/tests/search', adminAuthMiddleware, searchListeningTests);
router.post('/listening/tests/publish', adminAuthMiddleware, requireRole, checkAdminActive, publishListeningTest);
router.post('/listening/test/edit/publish/:id', adminAuthMiddleware, requireRole, checkAdminActive, publishEditedListeningTest);
router.post('/listening/test/edit/save/draft/:id', adminAuthMiddleware, requireRole, checkAdminActive, saveEditedListeningTestDraft);
router.post('/listening/tests/edit/:id', adminAuthMiddleware, requireRole, checkAdminActive, getUpdatingListeningTest);
router.delete('/reading/tests/:id', adminAuthMiddleware, requireRole, checkAdminActive, deleteReadingTest);
router.delete('/listening/tests/:id', adminAuthMiddleware, requireRole, checkAdminActive, deleteListeningTest);
router.get('/users', adminAuthMiddleware, requireRole, checkAdminActive, getUserStats);
router.patch('/users/:id/status', adminAuthMiddleware, requireRole, checkAdminActive, toggleUserStatus);
router.get('/users/search', adminAuthMiddleware, requireRole, checkAdminActive, searchUsers);
router.get('/admins', adminAuthMiddleware, requireRole, checkAdminActive, getAdminStats);
router.post('/admins', adminAuthMiddleware, requireRole, checkAdminActive, createNewAdmin);
router.patch('/admin/activation/:id', adminAuthMiddleware, requireRole, checkAdminActive, toggleInactivationAdmin);
router.delete('/admin/:id', adminAuthMiddleware, requireRole, checkAdminActive, softDeleteAdmin);
router.get('/admins/search', adminAuthMiddleware, requireRole, checkAdminActive, searchAdmins);
router.get('/analytics', adminAuthMiddleware, requireRole, checkAdminActive, getAnalyticsStats);
router.get('/logs', adminAuthMiddleware, requireRole, checkAdminActive, getActivityLogs);
router.get('/logs/search', adminAuthMiddleware, requireRole, checkAdminActive, searchActivityLogs);
router.get('/reading/test/preview/:id', adminAuthMiddleware, getReadingTestPreview);
router.get('/listening/test/preview/:id', adminAuthMiddleware, getListeningTestPreview);

export default router;
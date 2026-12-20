import express from 'express';

import {adminAuthMiddleware, authMiddleware} from "../middlewares/auth.middleware.js";
import {getAdminDashboard, 
    registerAdmin, 
    loginAdmin, 
    refreshAdminToken, 
    saveDraftReadingTest, 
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

const router = express.Router();

router.get('/dashboard', adminAuthMiddleware, getAdminDashboard);
router.post('/register', registerAdmin);
router.post('/login', loginAdmin);
router.post('/token/refresh', adminAuthMiddleware, refreshAdminToken);
router.post('/reading/tests/save', adminAuthMiddleware, saveReadingTest);
router.get('/reading/tests', adminAuthMiddleware, getReadingTests);
router.get('/reading/tests/search', adminAuthMiddleware, searchReadingTests);
router.post('/reading/tests/edit/:id', adminAuthMiddleware, getUpdatingReadingTest);
router.post('/reading/test/edit/save/draft/:id', adminAuthMiddleware, updateReadingTest);
router.post('/reading/tests/publish', adminAuthMiddleware, publishReadingTest);
router.post('/reading/test/edit/publish/:id', adminAuthMiddleware, publishEditedReadingTest);
router.post('/listening/tests/save', adminAuthMiddleware, saveDraftListeningTest);
router.get('/listening/tests', adminAuthMiddleware, getListeningTests);
router.get('/listening/tests/search', adminAuthMiddleware, searchListeningTests);
router.post('/listening/tests/publish', adminAuthMiddleware, publishListeningTest);
router.post('/listening/test/edit/publish/:id', adminAuthMiddleware, publishEditedListeningTest);
router.post('/listening/test/edit/save/draft/:id', adminAuthMiddleware, saveEditedListeningTestDraft);
router.post('/listening/tests/edit/:id', adminAuthMiddleware, getUpdatingListeningTest);
router.delete('/reading/tests/:id', adminAuthMiddleware, deleteReadingTest);
router.delete('/listening/tests/:id', adminAuthMiddleware, deleteListeningTest);
router.get('/users', adminAuthMiddleware, getUserStats);
router.patch('/users/:id/status', adminAuthMiddleware, toggleUserStatus);
router.get('/users/search', adminAuthMiddleware, searchUsers);
router.get('/admins', adminAuthMiddleware, getAdminStats);
router.post('/admins', adminAuthMiddleware, createNewAdmin);
router.patch('/admin/activation/:id', adminAuthMiddleware, toggleInactivationAdmin);
router.delete('/admin/:id', adminAuthMiddleware, softDeleteAdmin);
router.get('/admins/search', adminAuthMiddleware, searchAdmins);
router.get('/analytics', adminAuthMiddleware, getAnalyticsStats);
router.get('/logs', adminAuthMiddleware, getActivityLogs);
router.get('/logs/search', adminAuthMiddleware, searchActivityLogs);
router.get('/reading/test/preview/:id', adminAuthMiddleware, getReadingTestPreview);
router.get('/listening/test/preview/:id', adminAuthMiddleware, getListeningTestPreview);

export default router;
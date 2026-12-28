import {
    getAdminDataFromDB, 
    getAdminDashboardData, 
    saveDraftReadingTestToDB, 
    getReadingTestsFromDB, 
    searchReadingTestFromDB, 
    updateReadingTestByIdOnDB, 
    getUpdatingReadingTestByIdOnDB, 
    publishReadingTestToDB, 
    publishUpdatedReadingTestOnDB, 
    saveDraftListeningTestToDB, 
    getListeningTestsFromDB,
    searchListeningTestFromDB,
    publishListeningTestToDB,
    publishUpdatedListeningTestOnDB,
    updateListeningTestByIdOnDB,
    getUpdatingListeningTestByIdOnDB,
    softDeleteReadingTestByIdOnDB,
    softDeleteListeningTestByIdOnDB,
    getUserStatsFromDB,
    toggleUserStatusOnDB,
    searchUsersFromDB,
    getAdminStatsFromDB,
    createNewAdminOnDB,
    toggleInactivationAdminOnDB,
    softDeleteAdminOnDB,
    searchAdminsFromDB,
    // getAnalyticsStatsFromDB, // ANALYTICS OFF
    // getActivityLogsFromDB, // ACTIVITY LOGS OFF
    // searchActivityLogFromDB, // ACTIVITY LOGS OFF
    getReadingTestPreviewFromDB,
    getListeningTestPreviewFromDB
    } from '../services/admin.service.js';
import { ADMIN_ROLES } from '../constants/adminroles.js';
import { ADMIN_CREATE } from '../constants/admincreate.js';
import { cleanSearchQuery } from '../helpers/search.helper.js';
import mongoose from "mongoose";

// export const registerAdmin = async (req, res, next) => {
//     try{
//         const { username, email, password, role } = req.body;
//         if(!username || !email || !password || !role){
//             return res.status(400).json({ message: "All fields are required" });
//         }

//         const result = await registerNewAdminToDB(username, email, password, role);
//         res.status(201).json(result);
//     }catch(err){
//         next(err);
//     }
// }

export const loginAdmin = async (req, res, next) => {
    try {
        const { password } = req.body;
        const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
        if (!email || typeof password !== "string" || !password) {
            return res.status(400).json({
                message: "Admin email and password are required",
                data: { success: false },
            });
        }

        const result = await getAdminDataFromDB(email, password);
        return res.status(200).json(result);
    } catch (err) {
        next(err);
    }
};

export const getAdminDashboard = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const result = await getAdminDashboardData(adminId);
        res.status(200).json(result);
    }catch(err){
        next(err);
    }
}

export const refreshAdminToken = async (req, res, next) => {
    try{
        const {adminId, username, email, role} = req.admin;
        
        const adminToken = jwt.sign({ adminId, username, email, role }, process.env.JWT_SECRET, { expiresIn: "20d" });
        const result = {
            message: "Admin token refreshed",
            data: {
                success: true,
                adminToken,
            }
        };
        res.status(200).json(result);
    }catch(err){
        next(err);
    }
}

// export const publishReadingTest = async (req, res, next) => {
//     try{
//         const { adminId, username, email, role } = req.admin;
//         const {status, title, passages, questionGroups, questionsCount} = req.body;

//         if(!status || !title || questionGroups.length === 0 || passages.length === 0 || !questionsCount){
//             return res.status(400).json({ message: "Reading test data is required" });
//         }

//         console.log({status, title, passages, questionGroups, questionsCount});
//     }catch(err){
//         next(err);
//     }
// }

export const saveDraftReadingTest = async (req, res, next) => {
    try{
        const { adminId, username, email, role } = req.admin;
        const {status, title, passages, questionGroups, questionsCount} = req.body;

        if(!status || !title || questionGroups.length === 0 || passages.length === 0 || !questionsCount){
            return res.status(400).json({ message: "Reading test data is required" });
        }

        console.log({status, title, passages, questionGroups, questionsCount});

    }catch(err){
        next(err);
    }
}

export const saveReadingTest = async (req, res, next) => {
    try{
        const { adminId, username, email, role } = req.admin;
        const {status, title, passages, questionGroups, questionsCount} = req.body;

        if(!status || !title || questionGroups.length === 0 || passages.length === 0 || !questionsCount){
            return res.status(400).json({ message: "Reading test data is required" });
        }

        function isEmpty(value) {
            return typeof value !== "string" || value.trim() === "";
        }

        if (isEmpty(title)) {
            return res.status(400).json({
                message: "Title is required."
            });
        }

        for (const passage of passages) {
            if (isEmpty(passage.title)) {
                return res.status(400).json({
                    message: `Passage ${passage.id} title is required.`
                });
            }

            if (isEmpty(passage.text)) {
                return res.status(400).json({
                    message: `Passage ${passage.id} text is required.`
                });
            }
        }

        for (const group of questionGroups) {
            if (isEmpty(group.instruction)) {
                return res.status(400).json({
                    message: `Instruction is required for question group ${group.id}.`
                });
            }

            for (const question of group.questions) {
                if (isEmpty(question.text)) {
                    return res.status(400).json({
                        message: `Question ${question.number} text is required.`
                    });
                }

                if (isEmpty(question.answer)) {
                    return res.status(400).json({
                        message: `Question ${question.number} answer is required.`
                    });
                }
            }
        }

        if(status.toLowerCase() === "draft"){
            const result = await saveDraftReadingTestToDB(adminId, {status, title, passages, questionGroups, questionsCount});
            res.status(201).json(result);
        }
    }catch(err){
        next(err);
    }
}

export const getReadingTests = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(10, Math.max(1, parseInt(req.query.limit) || 10));
        const resultReadingTestsData = await getReadingTestsFromDB(page, limit);
        return res.status(200).json(resultReadingTestsData);
    }catch(err){
        next(err);
    }
}

export const searchReadingTests = async (req, res, next) => {
    try{
        const q = cleanSearchQuery(req.query.q);
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(10, Math.max(1, parseInt(req.query.limit) || 10));

        if(!q){
            return res.json([]);
        }

        const searchResult = await searchReadingTestFromDB(q, page, limit);
        return res.status(200).json(searchResult);
    }catch(err){
        next(err);
    }
}

export const getUpdatingReadingTest = async (req, res, next) => {
    try{
        const {readingId} = req.body;
        const updatingReadingTestData = await getUpdatingReadingTestByIdOnDB(readingId);
        return res.json(updatingReadingTestData); 
    }catch(err){
        next(err);
    }
}

export const updateReadingTest = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const readingTestId = req.params.id;
        const {payload} = req.body;

        if (!mongoose.isValidObjectId(readingTestId)) {
            return res.status(400).json({ message: "Invalid test id", data: { success: false } });
        }
        if (!payload || typeof payload !== "object") {
            return res.status(400).json({ message: "Test data is required", data: { success: false } });
        }

        function isEmpty(value) {
            return typeof value !== "string" || value.trim() === "";
        }

        if (isEmpty(payload.title)) {
            return res.status(400).json({
                message: "Title is required."
            });
        }

        for (const passage of payload.passages) {
            if (isEmpty(passage.title)) {
                return res.status(400).json({
                    message: `Passage ${passage.id} title is required.`
                });
            }

            if (isEmpty(passage.text)) {
                return res.status(400).json({
                    message: `Passage ${passage.id} text is required.`
                });
            }
        }

        for (const group of payload.questionGroups) {
            if (isEmpty(group.instruction)) {
                return res.status(400).json({
                    message: `Instruction is required for question group ${group.id}.`
                });
            }

            for (const question of group.questions) {
                if (isEmpty(question.text)) {
                    return res.status(400).json({
                        message: `Question ${question.number} text is required.`
                    });
                }

                if (isEmpty(question.answer)) {
                    return res.status(400).json({
                        message: `Question ${question.number} answer is required.`
                    });
                }
            }
        }

        const updateReadingTestById = await updateReadingTestByIdOnDB(readingTestId, adminId, payload); 

        return res.json(updateReadingTestById);
    }catch(err){
        next(err);
    }
}

export const publishReadingTest = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const {status, title, passages, questionGroups, questionsCount} = req.body;
        if(!status || !title || questionGroups.length === 0 || passages.length === 0 || !questionsCount){
            return res.status(400).json({ message: "Reading test data is required" });
        }

        function isEmpty(value) {
            return typeof value !== "string" || value.trim() === "";
        }

        if (isEmpty(title)) {
            return res.status(400).json({
                message: "Title is required."
            });
        }

        for (const passage of passages) {
            if (isEmpty(passage.title)) {
                return res.status(400).json({
                    message: `Passage ${passage.id} title is required.`
                });
            }

            if (isEmpty(passage.text)) {
                return res.status(400).json({
                    message: `Passage ${passage.id} text is required.`
                });
            }
        }

        for (const group of questionGroups) {
            if (isEmpty(group.instruction)) {
                return res.status(400).json({
                    message: `Instruction is required for question group ${group.id}.`
                });
            }

            for (const question of group.questions) {
                if (isEmpty(question.text)) {
                    return res.status(400).json({
                        message: `Question ${question.number} text is required.`
                    });
                }

                if (isEmpty(question.answer)) {
                    return res.status(400).json({
                        message: `Question ${question.number} answer is required.`
                    });
                }
            }
        }

        const resultPublishReadingTest = await publishReadingTestToDB(adminId, {status, title, passages, questionGroups, questionsCount});
        return res.json(resultPublishReadingTest);
    }catch(err){
        next(err);
    }
}

export const publishEditedReadingTest = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const readingTestId = req.params.id;
        const {payload} = req.body;

        if (!mongoose.isValidObjectId(readingTestId)) {
            return res.status(400).json({ message: "Invalid test id", data: { success: false } });
        }
        if (!payload || typeof payload !== "object") {
            return res.status(400).json({ message: "Test data is required", data: { success: false } });
        }

        function isEmpty(value) {
            return typeof value !== "string" || value.trim() === "";
        }

        if (isEmpty(payload.title)) {
            return res.status(400).json({
                message: "Title is required."
            });
        }

        for (const passage of payload.passages) {
            if (isEmpty(passage.title)) {
                return res.status(400).json({
                    message: `Passage ${passage.id} title is required.`
                });
            }

            if (isEmpty(passage.text)) {
                return res.status(400).json({
                    message: `Passage ${passage.id} text is required.`
                });
            }
        }

        for (const group of payload.questionGroups) {
            if (isEmpty(group.instruction)) {
                return res.status(400).json({
                    message: `Instruction is required for question group ${group.id}.`
                });
            }

            for (const question of group.questions) {
                if (isEmpty(question.text)) {
                    return res.status(400).json({
                        message: `Question ${question.number} text is required.`
                    });
                }

                if (isEmpty(question.answer)) {
                    return res.status(400).json({
                        message: `Question ${question.number} answer is required.`
                    });
                }
            }
        }

        const publishUpdatedReadingTestById = await publishUpdatedReadingTestOnDB(readingTestId, adminId, payload); 

        return res.json(publishUpdatedReadingTestById);
        
    }catch(err){
        next(err);
    }
}

export const saveDraftListeningTest = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const {status, title, youtubeUrl, parts, questionGroups, questionsCount} = req.body;
        
        function isEmpty(value) {
            return typeof value !== "string" || value.trim() === "";
        }

        if (isEmpty(title)) {
            return res.status(400).json({
                message: "Title is required."
            });
        }

        if (isEmpty(youtubeUrl)) {
            return res.status(400).json({
                message: "YouTube URL is required."
            });
        }

        for (const group of questionGroups) {
            if (isEmpty(group.instruction)) {
                return res.status(400).json({
                    message: `Instruction is required for question group ${group.id}.`
                });
            }

            for (const question of group.questions) {
                if (isEmpty(question.text)) {
                    return res.status(400).json({
                        message: `Question ${question.number} text is required.`
                    });
                }

                if (isEmpty(question.answer)) {
                    return res.status(400).json({
                        message: `Question ${question.number} answer is required.`
                    });
                }
            }
        }

        const saveDraftListeningTest = await saveDraftListeningTestToDB(adminId, {status, title, youtubeUrl, parts, questionGroups, questionsCount});
        return res.json(saveDraftListeningTest);
    }catch(err){
        next(err);
    }
}

export const getListeningTests = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(10, Math.max(1, parseInt(req.query.limit) || 10));
        const resultListeningTestsData = await getListeningTestsFromDB(page, limit);
        return res.status(200).json(resultListeningTestsData);
    }catch(err){
        next(err);
    }
}

export const searchListeningTests = async (req, res, next) => {
    try{
        const q = cleanSearchQuery(req.query.q);
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(10, Math.max(1, parseInt(req.query.limit) || 10));

        if(!q){
            return res.json([]);
        }

        const searchResult = await searchListeningTestFromDB(q, page, limit);
        return res.status(200).json(searchResult);
    }catch(err){
        next(err);
    }
}

export const publishListeningTest = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const {status, title, youtubeUrl, parts, questionGroups, questionsCount} = req.body;

        function isEmpty(value) {
            return typeof value !== "string" || value.trim() === "";
        }

        if (isEmpty(title)) {
            return res.status(400).json({
                message: "Title is required."
            });
        }

        if (isEmpty(youtubeUrl)) {
            return res.status(400).json({
                message: "YouTube URL is required."
            });
        }

        for (const group of questionGroups) {
            if (isEmpty(group.instruction)) {
                return res.status(400).json({
                    message: `Instruction is required for question group ${group.id}.`
                });
            }

            for (const question of group.questions) {
                if (isEmpty(question.text)) {
                    return res.status(400).json({
                        message: `Question ${question.number} text is required.`
                    });
                }

                if (isEmpty(question.answer)) {
                    return res.status(400).json({
                        message: `Question ${question.number} answer is required.`
                    });
                }
            }
        }

        const resultPublishListeningTest = await publishListeningTestToDB(adminId, {status, title, youtubeUrl, parts, questionGroups, questionsCount});
        return res.json(resultPublishListeningTest);

    }catch(err){
        next(err);
    }
}

export const publishEditedListeningTest = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const listeningTestId = req.params.id;
        const {payload} = req.body;

        if (!mongoose.isValidObjectId(listeningTestId)) {
            return res.status(400).json({ message: "Invalid test id", data: { success: false } });
        }
        if (!payload || typeof payload !== "object") {
            return res.status(400).json({ message: "Test data is required", data: { success: false } });
        }

        function isEmpty(value) {
            return typeof value !== "string" || value.trim() === "";
        }
        
        if (isEmpty(payload.title)) {
            return res.status(400).json({
                message: "Title is required."
            });
        }

        if (isEmpty(payload.youtubeUrl)) {
            return res.status(400).json({
                message: "YouTube URL is required."
            });
        }

        for (const group of payload.questionGroups) {
            if (isEmpty(group.instruction)) {
                return res.status(400).json({
                    message: `Instruction is required for question group ${group.id}.`
                });
            }
        }

        const publishUpdatedListeningTestById = await publishUpdatedListeningTestOnDB(listeningTestId, adminId, payload);
        return res.json(publishUpdatedListeningTestById);
    }catch(err){
        next(err);
    }
}

export const saveEditedListeningTestDraft = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const listeningTestId = req.params.id;
        const {payload} = req.body;

        if (!mongoose.isValidObjectId(listeningTestId)) {
            return res.status(400).json({ message: "Invalid test id", data: { success: false } });
        }
        if (!payload || typeof payload !== "object") {
            return res.status(400).json({ message: "Test data is required", data: { success: false } });
        }
    
        function isEmpty(value) {
            return typeof value !== "string" || value.trim() === "";
        }

        if (isEmpty(payload.title)) {
            return res.status(400).json({
                message: "Title is required."
            });
        }

        if (isEmpty(payload.youtubeUrl)) {
            return res.status(400).json({
                message: "YouTube URL is required."
            });
        }

        for (const group of payload.questionGroups) {
            if (isEmpty(group.instruction)) {
                return res.status(400).json({
                    message: `Instruction is required for question group ${group.id}.`
                });
            }
        }

        const updateListeningTestById = await updateListeningTestByIdOnDB(listeningTestId, adminId, payload);
        return res.json(updateListeningTestById);
    }catch(err){
        next(err);
    }
}

export const getUpdatingListeningTest = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const {listeningTestId} = req.body;
        function isEmpty(value) {
            return typeof value !== "string" || value.trim() === "";
        }

        if (isEmpty(listeningTestId)) {
            return res.status(400).json({
                message: "Listening test ID is required."
            });
        }

        console.log("Fetching updating listening test data for ID:", listeningTestId);

        const updatingListeningTestData = await getUpdatingListeningTestByIdOnDB(listeningTestId);
        return res.json(updatingListeningTestData);
    }catch(err){
        next(err);
    }
}

export const deleteReadingTest = async (req, res, next) => {
    try{
        const {id} = req.params;
        const {adminId} = req.admin;
        const {cachePage, cacheLimit} = req.body;

        function isEmpty(value) {
            return typeof value !== "string" || value.trim() === "";
        }

        if(isEmpty(id)){
            return res.status(400).json({
                message: "Reading test id is undefined",
                data: {
                    success: false
                }
            });
        }

        const deleteReadingTestByIdResultByService = await softDeleteReadingTestByIdOnDB(id, adminId, cachePage, cacheLimit);
        return res.json(deleteReadingTestByIdResultByService);
    }catch(err){
        next(err);
    }
}

export const deleteListeningTest = async (req, res, next) => {
    try{
        const {id} = req.params;
        const {adminId} = req.admin;
        const {cachePage, cacheLimit} = req.body;

        function isEmpty(value) {
            return typeof value !== "string" || value.trim() === "";
        }

        if(isEmpty(id)){
            return res.status(400).json({
                message: "Listening test id is undefined",
                data: {
                    success: false
                }
            });
        }

        console.log(cachePage, cacheLimit);

        const deleteListeningTestByIdResultByService = await softDeleteListeningTestByIdOnDB(id, adminId, cachePage, cacheLimit);
        return res.json(deleteListeningTestByIdResultByService);
    }catch(err){
        next(err);
    }
}

export const getUserStats = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(10, Math.max(1, parseInt(req.query.limit) || 10));
        
        const userStats = await getUserStatsFromDB(adminId, limit, page);
        return res.json(userStats);
    }catch(err){
        next(err);
    }
}

export const toggleUserStatus = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const {id} = req.params;

        const {page, limit} = req.body;

        const isEmptyNumber = (value) => {
            return typeof value !== "number" || !Number.isFinite(value);
        };

        if(isEmptyNumber(page) || isEmptyNumber(limit)){
            return res.json({
                message: "Page or/and limit is empty"
            });
        }

        const resultToggleUserStatus = await toggleUserStatusOnDB(adminId, id, limit, page);
        return res.json(resultToggleUserStatus);
    }catch(err){
        next(err)
    }
}

export const searchUsers = async (req, res, next) => {
    try{
        const q = cleanSearchQuery(req.query.q);
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(10, Math.max(1, parseInt(req.query.limit) || 10));

        if(!q){
            return res.json([]);
        }

        const searchResult = await searchUsersFromDB(q, page, limit);
        return res.json(searchResult);
    }catch(err){
        next(err);
    }
}

export const getAdminStats = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(10, Math.max(1, parseInt(req.query.limit) || 10));

        const adminsData = await getAdminStatsFromDB(adminId, limit, page);
        return res.json(adminsData);
    }catch(err){
        next(err);
    }
}

export const createNewAdmin = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const creatorRole = req.admin.role;
        const {username, email, password, role, cachePage, cacheLimit} = req.body;

        function isEmpty(value) {
            return typeof value !== "string" || value.trim() === "";
        }

        if(isEmpty(username) || isEmpty(email) || isEmpty(password) || isEmpty(role)){
            return res.json({
                message: "Make sure that all required fields are filled"
            });
        }

        if (!Object.values(ADMIN_ROLES).includes(role)) {
            return res.status(400).json({
                message: "Invalid admin role",
                data: {
                    success: false
                }
            });
        }

        if(!ADMIN_CREATE[creatorRole]){
            return res.status(403).json({
                message: "You can't create new admin",
                data: {
                    success: false
                }
            });
        }

        if(!ADMIN_CREATE[creatorRole].includes(role)){
            return res.status(403).json({
                message: "You are not allowed to create new admin",
                data: {
                    success: false
                }
            });
        }

        const newAdmin = await createNewAdminOnDB(adminId, {username, email, password, role, cachePage, cacheLimit});
        return res.json(newAdmin);
    }catch(err){
        next(err);
    }
}

export const toggleInactivationAdmin = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const {id} = req.params;
        const {cachePage, cacheLimit} = req.body;

        const adminInactivationResult = await toggleInactivationAdminOnDB(adminId, id, cacheLimit, cachePage);
        return res.json(adminInactivationResult);
    }catch(err){
        next(err);
    }
}

export const softDeleteAdmin = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const {id} = req.params;
        const {cachePage, cacheLimit} = req.body;

        const softDeleteAdminResult = await softDeleteAdminOnDB(adminId, id, cacheLimit, cachePage);
        return res.json(softDeleteAdminResult);
    }catch(err){
        next(err);
    }
}

export const searchAdmins = async (req, res, next) => {
    try{
        const q = cleanSearchQuery(req.query.q);
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(10, Math.max(1, parseInt(req.query.limit) || 10));

        if(!q){
            return res.json([]);
        }

        const searchResult = await searchAdminsFromDB(q, page, limit);
        return res.json(searchResult);
    }catch(err){
        next(err);
    }
}

// ANALYTICS OFF
// export const getAnalyticsStats = async (req, res, next) => {
//     try{
//         const {range} = req.query;
//         const refreshing = req.query.refreshing === "true";
//
//         if(!range){
//             return res.json({
//                 message: "Range is empty"
//             });
//         }
//
//         const analyticsResult = await getAnalyticsStatsFromDB(range, refreshing);
//         return res.json(analyticsResult);
//     }catch(err){
//         next(err);
//     }
// }

// ACTIVITY LOGS OFF
// export const getActivityLogs = async (req, res, next) => {
//     try{
//         const page = Math.max(1, parseInt(req.query.page) || 1);
//         const limit = Math.min(10, Math.max(1, parseInt(req.query.limit) || 10));
//         const {adminId} = req.admin;
//         const refreshing = req.query.refreshing === "true";
//         console.log("Refreshing in controller", refreshing);
//         const activityLogs = await getActivityLogsFromDB(adminId, page, limit, refreshing);
//         return res.json(activityLogs);
//     }catch(err){
//         next(err);
//     }
// }

// ACTIVITY LOGS OFF
// export const searchActivityLogs = async (req, res, next) => {
//     try{
//         const {adminId} = req.admin;
//         const q = cleanSearchQuery(req.query.q);
//         const page = Math.max(1, parseInt(req.query.page) || 1);
//         const limit = Math.min(10, Math.max(1, parseInt(req.query.limit) || 10));
//
//         if(!q){
//             return res.json([]);
//         }
//
//         const searchResult = await searchActivityLogFromDB(adminId, q, page, limit);
//         return res.json(searchResult);
//     }catch(err){
//         next(err);
//     }
// }

export const getReadingTestPreview = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const {id} = req.params;

        const readingTestPreview = await getReadingTestPreviewFromDB(adminId, id);
        return res.json(readingTestPreview);
    }catch(err){
        next(err);
    }
}

export const getListeningTestPreview = async (req, res, next) => {
    try{
        const {adminId} = req.admin;
        const {id} = req.params;

        const listeningTestPreview = await getListeningTestPreviewFromDB(adminId, id);
        return res.json(listeningTestPreview);
    }catch(err){
        next(err);
    }
}
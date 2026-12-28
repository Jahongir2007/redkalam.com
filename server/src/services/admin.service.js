import {Admin} from '../models/admin.model.js';
import {Essay} from '../models/essay.model.js';
import {User} from '../models/user.model.js';
import {ReadingTest} from '../models/reading.model.js';
// ACTIVITY LOGS OFF
// import {ActivityLog} from '../models/activitylog.model.js';
import {ListeningTest} from '../models/listening.model.js';
import AuthVerify from 'auth-verify';
import jwt from 'jsonwebtoken';
import { redisConnection } from '../../src/config/redis.js';
// ANALYTICS OFF
// import { getUserMetrics, getDateRange, getAverageSessionDuration, getTestCompletionRate, getAverageIELTSBandScores } from '../helpers/analyticsevent.helper.js';
import metricsService from './metrics.service.js';
import { ROLE_PERMISSIONS } from '../constants/adminpremissions.js';
import { escapeRegex } from '../helpers/search.helper.js';
import { httpError } from "../errors/http.error.js";

const auth = new AuthVerify();
const redis = redisConnection;

const saveNextTestVersion = async (Model, id, adminId, fields, status) => {
    const current = await Model.findById(id).select("testId").lean();
    if (!current) throw httpError(404, "Test not found");

    const latest = await Model.findOne({ testId: current.testId }).sort({ version: -1 }).select("version isDeleted").lean();
    if (latest.isDeleted) throw httpError(404, "Test not found");

    let next;
    try {
        next = await Model.create({ ...fields, testId: current.testId, version: latest.version + 1, status, createdBy: adminId, updatedBy: adminId });
    } catch (err) {
        if (err?.code === 11000) throw httpError(409, "This test was just changed by someone else. Reload it and try again.");
        throw err;
    }

    await Model.updateMany({ testId: current.testId, _id: { $ne: next._id } }, { isLatestVersion: false });
    return next;
};

const readingFields = ({ title, passages, questionGroups, questionsCount }) => ({ title, passages, questionGroups, questionsCount });
const listeningFields = ({ title, youtubeUrl, parts, questionGroups, questionsCount }) => ({ title, youtubeUrl, parts, questionGroups, questionsCount });

export const registerNewAdminToDB = async (username, email, password, role) => {
    try {

        const existingAdmin = await Admin.findOne({ email });
        if (existingAdmin) {
            return { 
                message: "Admin already exists", 
                data: { success: false } 
            };
        }

        const hashedPassword = await auth.crypto.hash(password);

        const admin = new Admin({ username, email, password: hashedPassword, role });
        await admin.save();

        const adminToken = jwt.sign({ adminId: admin._id, username, email, role }, process.env.JWT_SECRET, { expiresIn: "20d" });
        return { 
            message: "Admin successfully registered", 
            data: {
                success: true,
                adminToken,
            } 
        };
    } catch (err) {
        console.error("Error registering new admin:", err);
        return { 
            message: "Error occurred while registering admin", 
            data: { success: false } 
        };
    }
};

const WRONG_LOGIN = "Wrong email or password";
const DUMMY_HASH = await auth.crypto.hash("not-a-real-password");

export const getAdminDataFromDB = async (email, password) => {
    const admin = await Admin.findOne({ email }).lean();
    const usable = admin && admin.isActive && !admin.isDeleted;

    const isPasswordCorrect = await auth.crypto.verify(password, usable ? admin.password : DUMMY_HASH);
    if (!usable || !isPasswordCorrect) throw httpError(401, WRONG_LOGIN);

    const adminToken = jwt.sign(
        { adminId: admin._id, username: admin.username, email: admin.email, role: admin.role, permissions: ROLE_PERMISSIONS[admin.role], isActive: admin.isActive },
        process.env.JWT_SECRET,
        { expiresIn: "20d" }
    );
    return {
        message: "Admin successfully logged in",
        data: { success: true, adminToken },
    };
};

export const getAdminDashboardData = async (adminId) => {
    try {
        const admin = await Admin.findById(adminId);
        if (!admin) {
            return { 
                message: "Admin not found", 
                data: { success: false } 
            };
        }

        const cachedData = await redis.get(`admin:dashboard`);
        if(cachedData){
            return JSON.parse(cachedData); 
        }

        const getEssayCount = await Essay.countDocuments({ isDeleted: false, isLatestVersion: true });
        const getUserCount = await User.countDocuments({});
        const getReadingTestCount = await ReadingTest.countDocuments({ isDeleted: false, isLatestVersion: true });
        const getListeningTestCount = await ListeningTest.countDocuments({ isDeleted: false, isLatestVersion: true });

        await redis.set(`admin:dashboard`, JSON.stringify({
            message: "Admin dashboard data retrieved successfully", 
            data: { success: true, essayCount: getEssayCount, userCount: getUserCount, readingTestCount: getReadingTestCount, listeningTestCount: getListeningTestCount } 
        }), "EX", 300);
        // Add logic to fetch admin dashboard data based on the admin's information
        return { 
            message: "Admin dashboard data retrieved successfully", 
            data: { success: true, essayCount: getEssayCount, userCount: getUserCount, readingTestCount: getReadingTestCount, listeningTestCount: getListeningTestCount } 
        };
    } catch (err) {
        console.error("Error fetching admin dashboard data:", err);
        return { 
            message: "Error occurred while fetching admin dashboard data", 
            data: { success: false } 
        };
    }
};

export const saveDraftReadingTestToDB = async (adminId, testData) => {
    try {
        const admin = await Admin.findById(adminId);
        if (!admin) {
            return { 
                message: "Admin not found", 
                data: { success: false } 
            };
        }

        const readingTest = await ReadingTest.findOne({ title: testData.title }).lean();

        if(readingTest){
            return {
                message: "Reading Test with that title already created",
                data: {
                    success: false
                }
            }
        }

        const previousDraftTest = await ReadingTest.find({
            title: testData.title,
        })
        .sort({ version: -1 })
        .lean();

        if(previousDraftTest.length === 0){
            const customTestId = `${new Date().getFullYear()}-${new Date().getMonth() + 1}-${new Date().getDate()}-${crypto.randomUUID()}`;
            const draftTest = new ReadingTest({ ...testData, createdBy: adminId, status: 'draft', testId: customTestId, version: 1 });
            await draftTest.save();

            // ACTIVITY LOGS OFF
            // const activityLog = new ActivityLog({
            //     admin: adminId,
            //     role: admin.role,
            //     action: "save_draft_reading_test_version_1",
            //     resourceType: "ReadingTest",
            //     resourceId: draftTest._id
            // });
            // await activityLog.save();

            return { 
                message: "Draft reading test saved successfully", 
                data: { success: true, customTestId, version: 1, savedDraftTestId: draftTest._id } 
            };
        }else{
            console.log("Previous draft test found:", previousDraftTest);
            const lastTestVersion = previousDraftTest[0].version;
            const lastTestId = previousDraftTest[0].testId;

            const draftTest = new ReadingTest({ ...testData, createdBy: adminId, status: 'draft', testId: `${lastTestId}`, version: Number(lastTestVersion) + 1 });
            await draftTest.save();

            // ACTIVITY LOGS OFF
            // const activityLog = new ActivityLog({
            //     admin: adminId,
            //     role: admin.role,
            //     action: `save_draft_reading_test_version_${Number(lastTestVersion) + 1}`,
            //     resourceType: "ReadingTest",
            //     resourceId: draftTest._id
            // });
            // await activityLog.save();

            return { 
                message: "Draft reading test saved successfully", 
                data: { success: true, customTestId: draftTest.testId, version: draftTest.version, savedDraftTestId: draftTest._id } 
            };
        }
    }catch (err) {
        console.error("Error saving draft reading test:", err);
        return { 
            message: "Error occurred while saving draft reading test", 
            data: { success: false, savedDraftTestId: draftTest._id } 
        };
    }
}

export const getReadingTestsFromDB = async(page, limit) => {
    try{
        const cachedData = await redis.get(`admin:reading:tests:page=${page}:limit=${limit}`);

        if(cachedData){
            // console.log("From cache")
            return JSON.parse(cachedData); 
        }

        const readingTests = await ReadingTest.find({ isLatestVersion: true, isDeleted: false })
            .sort({ createdAt: - 1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        if(readingTests.length === 0){
            await redis.set(`admin:reading:tests:page=${page}:limit=${limit}`, JSON.stringify({
                message: "Reading tests not found",
                data: {
                    success: false
                }
            }), "EX", 3);

            return {
                message: "Reading tests not found",
                data: {
                    success: false
                }    
            }
        }

        await redis.set(`admin:reading:tests:page=${page}:limit=${limit}`, JSON.stringify({
            message: "Reading tests are successfully found",
            data: {
                success: true,
                readingTests
            }
        }), "EX", 300);

        return {
            message: "Reading tests are successfully found",
            data: {
                success: true,
                readingTests
            }
        };
    }catch(err){
        console.error("Error getting reading tests:", err);
        return {
            message: "Error occured on getting reading tests",
            data: {
                success: false
            }
        };
    }
}

export const searchReadingTestFromDB = async (searchQuery, page, limit) => {
    try{
        const searchResult = await ReadingTest.find(
            {$text: {$search: searchQuery}, isDeleted: false, isLatestVersion: true}, {score: {$meta: "textScore"}}
        ).sort({score: { $meta: "textScore" }})
        .skip((page - 1) * limit)
        .limit(limit)
        .lean();

        if(searchResult.length === 0){
            return {
                message: "Reading test not found",
                data: {
                    success: false
                }
            }
        }

        return {
            message: "Reading test successfully found",
            data: {
                success: true,
                searchResult
            }
        }
    }catch(err){
        console.error("Error occured while searching the reading test", err);
        return {
            message: "Error occured while searching the reading test",
            data: {
                success: false
            }
        }
    }
}

export const getUpdatingReadingTestByIdOnDB = async (readingId) => {
    try{
        const updatingReadingTest = await ReadingTest.findById(readingId).lean();

        if(!updatingReadingTest){
            return {
                message: "Reading Test not found",
                data: {
                    success: false
                }
            }
        }

        return {
            message: "Reading Test successfully found",
            data: {
                success: true,
                updatingReadingTest
            }
        }
    }catch(err){
        console.error(`Error occured while getting the data of updating reading test by id ${readingId}`, err);
        return {
            message: "Error occured while getting the data of updating reading test",
            data: {
                success: false
            }
        }
    }
}

export const updateReadingTestByIdOnDB = async (readingId, adminId, updatedReadingTestData) => {
    try{
        const admin = await Admin.findById(adminId);
        if (!admin) {
            return { 
                message: "Admin not found", 
                data: { success: false } 
            };
        }

        // const updateReadingTest = await ReadingTest.findByIdAndUpdate(readingId, 
        //     {$set: {...updatedReadingTestData, version: updatedReadingTestData.version + 1, updatedBy: adminId}},
        //     {new: true,  runValidators: true}
        // ).lean();
        
        // const readingTest = await ReadingTest.findById(readingId).select("version")

        // await ReadingTest.updateMany({ testId: updatedReadingTestData.testId }, { isLatestVersion: false });

        const updateReadingTest = await saveNextTestVersion(ReadingTest, readingId, adminId, readingFields(updatedReadingTestData), "draft");
        // await updateReadingTest.save();

        // ACTIVITY LOGS OFF
        // const activityLog = new ActivityLog({
        //     admin: adminId,
        //     role: admin.role,
        //     action: `save_draft_reading_test_version_${Number(updateReadingTest.version) + 1}`,
        //     resourceType: "ReadingTest",
        //     resourceId: updateReadingTest._id
        // });
        //
        // await activityLog.save();
        // if(!updateReadingTest){
        //     return {
        //         message: "Reading test with this id not found",
        //         data: {
        //             success: false
        //         }
        //     }
        // }

        return {
            message: "Reading test successfully updated",
            data: {
                success: true,
                version: updateReadingTest.version,
                customTestId: updateReadingTest.testId,
            }
        }
    }catch(err){
        console.error(`Error occured while update the reading test id=${readingId}`, err);
        if(err.status) throw err;
        return {
            message: "Error occured while updating the reading test",
            data: {
                success: false
            }
        }
    }
}

export const publishReadingTestToDB = async (adminId, testData) => {
    try{
        const admin = await Admin.findById(adminId);
        if (!admin) {
            return { 
                message: "Admin not found", 
                data: { success: false } 
            };
        }

        const readingTest = await ReadingTest.findOne({ title: testData.title }).lean();

        if(readingTest){
            return {
                message: "Reading Test with that title already created",
                data: {
                    success: false
                }
            }
        }

        // console.log(testData);

        const previousPublishedTest = await ReadingTest.find({
            title: testData.title,
        })
        .sort({ version: -1 })
        .lean();

        if(previousPublishedTest.length === 0){
            const customTestId = `${new Date().getFullYear()}-${new Date().getMonth() + 1}-${new Date().getDate()}-${crypto.randomUUID()}`;
            const publishedTest = new ReadingTest({ ...testData, createdBy: adminId, status: 'published', testId: customTestId, version: 1 });
            await publishedTest.save();

            // ACTIVITY LOGS OFF
            // const activityLog = new ActivityLog({
            //     admin: adminId,
            //     role: admin.role,
            //     action: "publish_reading_test_version_1",
            //     resourceType: "ReadingTest",
            //     resourceId: publishedTest._id
            // });
            // await activityLog.save();

            return { 
                message: "Published reading test saved successfully", 
                data: { success: true, customTestId, version: 1, savedPublishedTestId: publishedTest._id } 
            };
        }else{
            console.log("Previous published test found:", previousPublishedTest);
            const lastTestVersion = previousPublishedTest[0].version;
            const lastTestId = previousPublishedTest[0].testId;

            const publishedTest = new ReadingTest({ ...testData, createdBy: adminId, status: 'published', testId: `${lastTestId}`, version: Number(lastTestVersion) + 1 });
            await publishedTest.save();

            // ACTIVITY LOGS OFF
            // const activityLog = new ActivityLog({
            //     admin: adminId,
            //     role: admin.role,
            //     action: `publish_reading_test_version_${Number(lastTestVersion) + 1}`,
            //     resourceType: "ReadingTest",
            //     resourceId: publishedTest._id
            // });
            // await activityLog.save();

            return { 
                message: "Published reading test saved successfully", 
                data: { success: true, customTestId: publishedTest.testId, version: publishedTest.version, savedPublishedTestId: publishedTest._id } 
            };
        }

        const publishedTest = new ReadingTest({ ...testData, createdBy: adminId, status: 'published' });
        await publishedTest.save();

        // ACTIVITY LOGS OFF
        // const activityLog = new ActivityLog({
        //     admin: adminId,
        //     role: admin.role,
        //     action: "publish_reading_test",
        //     resourceType: "ReadingTest",
        //     resourceId: publishedTest._id
        // });
        // await activityLog.save();

        return {
            message: "Reading test successfully published",
            data: {
                success: true,
                publishedTestId: publishedTest._id
            }
        }
    }catch(err){
        console.error("Error occured while publishing reading test", err);
        return {
            message: "Error occured while publishing reading test",
            data: {
                success: false
            }
        }
    }
}

export const publishUpdatedReadingTestOnDB = async (readingId, adminId, updatedReadingTestData) => {
    try{
        const admin = await Admin.findById(adminId);
        if (!admin) {
            return { 
                message: "Admin not found", 
                data: { success: false } 
            };
        }

        // const updateReadingTest = await ReadingTest.findByIdAndUpdate(readingId, 
        //     {$set: updatedReadingTestData},
        //     {new: true,  runValidators: true}
        // ).lean();

        // const readingTest = await ReadingTest.findById(readingId).select("version");
        // await ReadingTest.updateMany({ testId: updatedReadingTestData.testId }, { isLatestVersion: false });

        const updatePublishReadingTest = await saveNextTestVersion(ReadingTest, readingId, adminId, readingFields(updatedReadingTestData), "published");
        // await updatePublishReadingTest.save();

        if(!updatePublishReadingTest){
            return {
                message: "Reading test with this id not found",
                data: {
                    success: false
                }
            }
        }

        // ACTIVITY LOGS OFF
        // const activityLog = new ActivityLog({
        //     admin: adminId,
        //     role: admin.role,
        //     action: "publish_updated_reading_test",
        //     resourceType: "ReadingTest",
        //     resourceId: updatePublishReadingTest._id
        // });
        // await activityLog.save();

        return {
            message: "Updated reading test successfully published",
            data: {
                success: true,
                version: updatePublishReadingTest.version,
                customTestId: updatePublishReadingTest.testId,
                publishedUpdatedReadingTestId: updatePublishReadingTest._id
            }
        }
    }catch(err){
        console.error("Error occured while publishing updated reading test", err);
        if(err.status) throw err;
        return {
            message: "Error occured while publishing updated reading test",
            data: {
                success: false
            }
        }
    }
}

export const saveDraftListeningTestToDB = async (adminId, testData) => {
    try {
        const admin = await Admin.findById(adminId);
        if (!admin) {
            return { 
                message: "Admin not found", 
                data: { success: false } 
            };
        }

        const listeningTest = await ListeningTest.findOne({ title: testData.title }).lean();

        if(listeningTest){ 
            return {
                message: "Listening test with this title already exists",
                data: {
                    success: false
                }
            }
        }

        const previousDraftTest = await ListeningTest.find({
            testId: testData.testId,
        })
        .sort({ version: -1 })
        .lean();

        if(previousDraftTest.length === 0){
            const customTestId = `${new Date().getFullYear()}-${new Date().getMonth() + 1}-${new Date().getDate()}-${crypto.randomUUID()}`;
            const draftTest = new ListeningTest({ ...testData, createdBy: adminId, status: 'draft', testId: customTestId, version: 1 });
            await draftTest.save();

            // ACTIVITY LOGS OFF
            // const activityLog = new ActivityLog({
            //     admin: adminId,
            //     role: admin.role,
            //     action: "save_draft_listening_test_version_1",
            //     resourceType: "ListeningTest",
            //     resourceId: draftTest._id
            // });
            //
            // await activityLog.save();  

            return {
                message: "Draft listening test saved successfully",
                data: {
                    success: true,
                    customTestId,
                    version: 1,
                    savedDraftTestId: draftTest._id
                }
            }
        }else{
            const lastTestVersion = previousDraftTest[0].version;
            const lastTestId = previousDraftTest[0].testId; 

            const draftTest = new ListeningTest({ ...testData, createdBy: adminId, status: 'draft', testId: `${lastTestId}`, version: Number(lastTestVersion) + 1 });
            await draftTest.save();

            // ACTIVITY LOGS OFF
            // const activityLog = new ActivityLog({
            //     admin: adminId,
            //     role: admin.role,
            //     action: `save_draft_listening_test_version_${Number(lastTestVersion) + 1}`,
            //     resourceType: "ListeningTest",
            //     resourceId: draftTest._id
            // });
            //
            // await activityLog.save();

            return {
                message: "Draft listening test saved successfully",
                data: {
                    success: true,
                    customTestId: draftTest.testId,
                    version: draftTest.version,
                    savedDraftTestId: draftTest._id
                }
            }
        }
    } catch (err) {
        console.error("Error saving draft listening test:", err);
        return {
            message: "Error occurred while saving draft listening test",
            data: {
                success: false
            }
        }
    }
}

export const getListeningTestsFromDB = async (page, limit) => {
    try {
        const cachedData = await redis.get(`admin:listening:tests:page=${page}:limit=${limit}`);
        if (cachedData) {
            console.log(`admin:listening:tests:page=${page}:limit=${limit}`);
            return JSON.parse(cachedData);
        }

        const listeningTests = await ListeningTest.find({ isLatestVersion: true, isDeleted: false })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        if (listeningTests.length === 0) {
            await redis.set(`admin:listening:tests:page=${page}:limit=${limit}`, JSON.stringify({
                message: "Listening tests not found",
                data: {
                    success: false
                }
            }), "EX", 3);
        }else{
            await redis.set(`admin:listening:tests:page=${page}:limit=${limit}`, JSON.stringify({
                message: "Listening tests are successfully found",
                data: {
                    success: true,
                    listeningTests
                }
            }), "EX", 300);

            return {
                message: "Listening tests are successfully found",
                data: {
                    success: true,
                    listeningTests
                }
            }
        }
    } catch (err) {
        console.error("Error fetching listening tests:", err);
        return {
            message: "Error occurred while fetching listening tests",
            data: {
                success: false
            }
        }
    }
}

export const searchListeningTestFromDB = async (searchQuery, page, limit) => {
    try {
        const searchResult = await ListeningTest.find({ title: { $regex: escapeRegex(searchQuery), $options: 'i' } })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();
        
        if (searchResult.length === 0) {
            return {
                message: "Listening test not found",
                data: {
                    success: false
                }
            }
        }

        return {
            message: "Listening test successfully found",
            data: {
                success: true,
                searchResult
            }
        }
    } catch (err) {
        console.error("Error occurred while searching the listening test:", err);
        return {
            message: "Error occurred while searching the listening test",
            data: {
                success: false
            }
        }
    }
}

export const publishListeningTestToDB = async (adminId, testData) => {
    try {
        const admin = await Admin.findById(adminId);
        if (!admin) {
            return { 
                message: "Admin not found", 
                data: { success: false } 
            };
        }

        const listeningTest = await ListeningTest.findOne({ title: testData.title }).lean();

        if (listeningTest) {
            return {
                message: "Listening Test with that title already created",
                data: {
                    success: false
                }
            }
        }

        const previousPublishedTest = await ListeningTest.find({
            testId: testData.testId,
        })
        .sort({ version: -1 })
        .lean();

        if (previousPublishedTest.length === 0) {
            const customTestId = `${new Date().getFullYear()}-${new Date().getMonth() + 1}-${new Date().getDate()}-${crypto.randomUUID()}`;
            const publishedTest = new ListeningTest({ ...testData, createdBy: adminId, status: 'published', testId: customTestId, version: 1 });
            await publishedTest.save();
            
            // ACTIVITY LOGS OFF
            // const activityLog = new ActivityLog({
            //     admin: adminId,
            //     role: admin.role,
            //     action: "publish_listening_test_version_1",
            //     resourceType: "ListeningTest",
            //     resourceId: publishedTest._id
            // });
            // await activityLog.save();

            return {
                message: "Listening test successfully published",
                data: {
                    success: true,
                    customTestId,
                    version: 1,
                    savedPublishedTestId: publishedTest._id
                }
            }
        } else {
            const lastTestVersion = previousPublishedTest[0].version;
            const lastTestId = previousPublishedTest[0].testId;

            const publishedTest = new ListeningTest({ ...testData, createdBy: adminId, status: 'published', testId: `${lastTestId}`, version: Number(lastTestVersion) + 1 });
            await publishedTest.save();

            // ACTIVITY LOGS OFF
            // const activityLog = new ActivityLog({
            //     admin: adminId,
            //     role: admin.role,
            //     action: `publish_listening_test_version_${Number(lastTestVersion) + 1}`,    
            //     resourceType: "ListeningTest",
            //     resourceId: publishedTest._id
            // });
            // await activityLog.save();
            
            return {
                message: "Listening test successfully published",
                data: {
                    success: true,
                    customTestId: publishedTest.testId,
                    version: publishedTest.version,
                    savedPublishedTestId: publishedTest._id
                }
            }
        }
    } catch (err) {
        console.error("Error publishing listening test:", err);
        return {
            message: "Error occurred while publishing listening test",
            data: {
                success: false
            }
        }
    }
}

export const publishUpdatedListeningTestOnDB = async (listeningId, adminId, updatedListeningTestData) => {
    try {
        const admin = await Admin.findById(adminId);

        if (!admin) {
            return { 
                message: "Admin not found", 
                data: { success: false } 
            };
        }

        // await ListeningTest.updateMany(
        //     { testId: updatedListeningTestData.testId, },
        //     { isLatestVersion: false }
        // );

        const updatePublishListeningTest = await saveNextTestVersion(ListeningTest, listeningId, adminId, listeningFields(updatedListeningTestData), "published");

        // ACTIVITY LOGS OFF
        // const activityLog = new ActivityLog({
        //     admin: adminId,
        //     role: admin.role,
        //     action: `publish_updated_listening_test_version_${Number(updatedListeningTestData.version) + 1}`,
        //     resourceType: "ListeningTest",
        //     resourceId: updatePublishListeningTest._id
        // });
        // await activityLog.save(); 

        return {
            message: "Updated listening test successfully published",
            data: {
                success: true,
                version: updatePublishListeningTest.version,
                customTestId: updatePublishListeningTest.testId,
                publishedUpdatedListeningTestId: updatePublishListeningTest._id
            }
        }
    } catch (err) {
        console.error("Error occurred while publishing updated listening test:", err);
        if(err.status) throw err;
        return {
            message: "Error occurred while publishing updated listening test",
            data: {
                success: false
            }
        }
    }
}

export const updateListeningTestByIdOnDB = async (listeningId, adminId, updatedListeningTestData) => {
    try {
        const admin = await Admin.findById(adminId);

        if (!admin) {
            return { 
                message: "Admin not found", 
                data: { success: false } 
            };
        }

        // await ListeningTest.updateMany(
        //     { testId: updatedListeningTestData.testId, },
        //     { isLatestVersion: false }
        // );

        const updateListeningTest = await saveNextTestVersion(ListeningTest, listeningId, adminId, listeningFields(updatedListeningTestData), "draft");
        // await updateListeningTest.save();

        // ACTIVITY LOGS OFF
        // const activityLog = new ActivityLog({
        //     admin: adminId,
        //     role: admin.role,
        //     action: `save_draft_listening_test_version_${Number(updatedListeningTestData.version) + 1}`,
        //     resourceType: "ListeningTest",
        //     resourceId: updateListeningTest._id
        // });
        // await activityLog.save();

        return {
            message: "Listening test successfully updated",
            data: {
                success: true,
                version: updateListeningTest.version,
                customTestId: updateListeningTest.testId,
                updatedListeningTestId: updateListeningTest._id
            }
        }
    } catch (err) {
        console.error("Error occurred while updating listening test:", err);
        if (err.status) throw err;
        return {
            message: "Error occurred while updating listening test",
            data: {
                success: false
            }
        }
    }
}

export const getUpdatingListeningTestByIdOnDB = async (listeningId) => {
    try {
        const updatingListeningTest = await ListeningTest.findById(listeningId).lean();
        
        if(!updatingListeningTest){
            return {
                message: "Listening Test not found",
                data: {
                    success: false
                }
            }
        }

        return {
            message: "Listening Test successfully found",
            data: {
                success: true,
                updatingListeningTest
            }
        }
    }catch(err){
        console.error(`Error occurred while getting the data of updating listening test by id ${listeningId}`, err);
        return {
            message: "Error occurred while getting the data of updating listening test",
            data: {
                success: false
            }
        }
    }
}

export const softDeleteReadingTestByIdOnDB = async (readingTestId, adminId, cachePage, cacheLimit) => {
    try{
        const admin = await Admin.findById(adminId);

        if(!admin){
            return {
                message: "Admin is not found",
                data: {
                    success: false
                }
            }
        }

        const readingTest = await ReadingTest.findById(readingTestId);

        if(!readingTest){
            return {
                message: "Reading test not found",
                data: {
                    success: false
                }
            }
        }

        const deleteReadingTestById = await ReadingTest.findByIdAndUpdate(readingTestId, 
            {$set: {isDeleted: true}},
            {new: true, runValidators: true}
        );

        const cacheExists = await redis.exists(`admin:reading:tests:page=${cachePage}:limit=${cacheLimit}`);

        if(cacheExists){
            await redis.del(`admin:reading:tests:page=${cachePage}:limit=${cacheLimit}`);
        }

        return {
            message: "Reading Test successfully deleted",
            data: {
                success: true
            }
        }
    }catch(err){
        console.error("Error occurred while deleting reading test", err);
        return {
            message: "Error occurred while deleting reading test",
            data: {
                success: false
            }
        }
    }
}

export const softDeleteListeningTestByIdOnDB = async (listeningTestId, adminId, cachePage, cacheLimit) => {
    try{
        const admin = await Admin.findById(adminId);

        if(!admin){
            return {
                message: "Admin is not found",
                data: {
                    success: false
                }
            }
        }

        const listeningTest = await ListeningTest.findById(listeningTestId);

        if(!listeningTest){
            return {
                message: "Listening test not found",
                data: {
                    success: false
                }
            }
        }

        console.log("cachePage: ", cachePage);
        console.log("cacheLimit: ", cacheLimit);

        const deleteListeningTestById = await ListeningTest.findByIdAndUpdate(listeningTestId, 
            {$set: {isDeleted: true}},
            {returnDocument: "after", runValidators: true}
        );

        const cacheExists = await redis.exists(`admin:listening:tests:page=${cachePage}:limit=${cacheLimit}`);

        if(cacheExists){
            await redis.del(`admin:listening:tests:page=${cachePage}:limit=${cacheLimit}`);
            console.log("Cache deleted");
        }

        return {
            message: "Listening Test successfully deleted",
            data: {
                success: true
            }
        }
    }catch(err){
        console.error("Error occurred while deleting listening test", err);
        return {
            message: "Error occurred while deleting listening test",
            data: {
                success: false
            }
        }
    }
}

export const getUserStatsFromDB = async (adminId, limit, page) => {
  try {
    const admin = await Admin.findById(adminId).lean();
    if(!admin){
        return {
            message: "Admin not found",
            data: {
                success: false
            }
        }
    }

    const cacheKey = `admin:users:page=${page}:limit=${limit}`
    const cachedData = await redis.get(cacheKey);
    if (cachedData) {
        return JSON.parse(cachedData);
    }

    const [userCount, users] = await Promise.all([
      User.countDocuments({}),
      User.find({})
        .select("username email isBanned createdAt")
        .lean()
    ]);

    await redis.set(cacheKey, JSON.stringify({
        message: "Users statistics successfully retrieved",
        data: {
            success: true,
            userCount,
            users
        }
    }), "EX", 300);

    return {
      message: "Users statistics successfully retrieved",
      data: {
        success: true,
        userCount,
        users
      }
    };
  } catch (err) {
    console.error("Error on getUserStatsFromDB:", err);
    return {
      message: "Error occurred while getting users statistics",
      data: {
        success: false
      }
    };
  }
};

export const toggleUserStatusOnDB = async (adminId, userId, cacheLimit, cachePage) => {
    try{
        const [admin, user] = await Promise.all([
            Admin.findById(adminId).select("username"),
            User.findById(userId).select("isBanned")
        ]);

        if(!admin){
            return {
                message: "Admin not found",
                data: {
                    success: false
                }
            }
        }

        if(!user){
            return {
                message: "User not found",
                data: {
                    success: false
                }
            }
        }

        user.isBanned = !user.isBanned;
        await user.save();

        await redis.del(`auth:user:${user._id}`);

        const cacheKey = `admin:users:page=${cachePage}:limit=${cacheLimit}`;
        await redis.del(cacheKey);
        
        return {
            message: "User status is successfully updated",
            data: {
                success: true
            }
        }
    }catch(err){
        console.error("Error on toggleUserStatusOnDB:", err);
        return {
            message: "Error occurred while changing user status",
            data: {
                success: false
            }
        }
    }
}

export const searchUsersFromDB = async (searchQuery, page, limit) => {
    try {
        const searchField = searchQuery.includes("@")
            ? "email"
            : "username";

        const searchResult = await User.find({
            [searchField]: {
                $regex: `^${escapeRegex(searchQuery)}`,
                $options: "i"
            }
        })
            .select("username email isBanned createdAt")
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        if (searchResult.length === 0) {
            return {
                message: "User not found",
                data: {
                    success: false
                }
            };
        }

        return {
            message: "Users successfully found",
            data: {
                success: true,
                searchResult
            }
        };
    } catch (err) {
        console.error(
            "Error occurred while searching the user",
            err
        );

        return {
            message: "Error occurred while searching the user",
            data: {
                success: false
            }
        };
    }
};

export const getAdminStatsFromDB = async (adminId, limit, page) => {
    try{
        const admin = await Admin.findById(adminId)
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        if(!admin){
            return {
                message: "Admin not found",
                data: {
                    success: false
                }
            }
        }

        const cacheKey = `admin:admins:page=${page}:limit=${limit}`;
        const cacheData = await redis.get(cacheKey);
        if(cacheData){
            return JSON.parse(cacheData);
        }

        const admins = await Admin.find({}).where({ isDeleted: false }).select("username email role isActive").lean();
        await redis.set(cacheKey, JSON.stringify({
            message: "Admins successfully found",
            data: {
                success: true,
                admins
            }
        }), "EX", 300);

        return {
            message: "Admins successfully found",
            data: {
                success: true,
                admins
            }
        }
    }catch(err){
        console.error("Error on getAdminStatsFromDB:", err);
        return {
            message: "Error occurred while getting admins data",
            data: {
                success: false
            }
        }
    }
}

export const createNewAdminOnDB = async (adminId, {username, email, password, role, cachePage, cacheLimit}) => {
    try{
        const [adminCreator, admin] = await Promise.all([
            Admin.findById(adminId).lean(),
            Admin.findOne({ email })
        ]);

        if(!adminCreator){
            return {
                message: "Admin not found",
                data: {
                    success: false
                }
            }
        }

        if(admin && admin.isDeleted === false){
            return {
                message: "Admin with this email already exists",
                data: {
                    success: false
                }
            }
        }else if(admin && admin.isDeleted === true){
            admin.username = username;
            const hashedPassword = await auth.crypto.hash(password);
            admin.password = hashedPassword;
            admin.role = role;
            admin.isDeleted = false;
            admin.isActive = true;
            
            await admin.save();

            const cacheKey = `admin:admins:page=${cachePage}:limit=${cacheLimit}`;
            await redis.del(cacheKey);

            return {
                message: "New admin created successfully",
                data: {
                    success: true
                }
            }
        }

        const hashedPassword = await auth.crypto.hash(password);

        await Admin.create({
            username,
            email,
            password: hashedPassword,
            role  
        });

        const cacheKey = `admin:admins:page=${cachePage}:limit=${cacheLimit}`;
        await redis.del(cacheKey);

        return {
            message: "New admin created successfully",
            data: {
                success: true
            }
        }
    }catch(err){
        console.error("Error occurred on createNewAdminOnDB:", err);
        return {
            message: "Error occurred while creating new admin",
            data: {
                success: false
            }
        }
    }
}

export const toggleInactivationAdminOnDB = async (adminId, inactivatedAdminId, cacheLimit, cachePage) => {
    try{
        const [admin, shouldBeInactivatedAdmin] = await Promise.all([
            Admin.findById(adminId).where({role: "super_admin"}).lean(),
            Admin.findOne({
                _id: inactivatedAdminId,
                role: { $ne: "super_admin" }
            })
        ]);

        if(!admin){
            return {
                message: "Admin not found or role for this action denied",
                data: {
                    success: false
                }
            }
        }

        if(!shouldBeInactivatedAdmin){
            return {
                message: "Admin should be inactivated not found",
                data: {
                    success: false
                }
            }
        }

        shouldBeInactivatedAdmin.isActive = !shouldBeInactivatedAdmin.isActive;
        await shouldBeInactivatedAdmin.save();

        const cacheKey = `admin:admins:page=${cachePage}:limit=${cacheLimit}`;
        await redis.del(cacheKey);

        return {
            message: shouldBeInactivatedAdmin.isActive === false ? "Admin successfully inactivated" : "Admin successfully activated",
            data: {
                success: true,
                isActive: shouldBeInactivatedAdmin.isActive
            }
        };
    }catch(err){
        console.error("Error on inactivateAdminOnDB:", err);
        return {
            message: "Error occurred while inactivating or activating admin",
            data: {
                success: false
            }
        }
    }
}

export const softDeleteAdminOnDB = async (adminId, shouldBeDeletedAdminId, cacheLimit, cachePage) => {
    try{
        const [admin, shouldBeDeletedAdmin] = await Promise.all([
            Admin.findById(adminId).lean(),
            Admin.findById(shouldBeDeletedAdminId)
        ]);
        
        if(!admin){
            return {
                message: "Admin not found",
                data: {
                    success: false
                }
            }
        }

        if(!shouldBeDeletedAdmin){
            return {
                message: "Admin for deleting not found",
                data: {
                    success: false
                }
            }
        }

        if(shouldBeDeletedAdmin.role === admin.role){
            return {
                message: "Access denied",
                data: {
                    success: false
                }
            }
        }

        if(admin.role !== "super_admin" && admin.role !== "admin"){
            return {
                message: "Access denied",
                data: {
                    success: false
                }
            }
        }

        if(shouldBeDeletedAdmin.role === "super_admin"){
            return {
                message: "Super admin can't be deleted",
                data: {
                    success: false
                }
            }
        }

        shouldBeDeletedAdmin.isDeleted = true;
        await shouldBeDeletedAdmin.save();

        const cacheKey = `admin:admins:page=${cachePage}:limit=${cacheLimit}`;
        await redis.del(cacheKey);

        return {
            message: "Admin is deleted successfully",
            data: {
                success: true
            }
        }
    }catch(err){
        console.error("Error on softDeleteAdminOnDB:", err);
        return {
            message: "Error occurred while deleting the admin",
            data: {
                success: false
            }
        }
    }
}

export const searchAdminsFromDB = async (searchQuery, page, limit) => {
    try {
        const searchField = searchQuery.includes("@")
            ? "email"
            : "username";

        // const result = await Admin.find({
        //     isDeleted: false,
        //     username: {
        //         $regex: "^Jahongir Sobirov",
        //         $options: "i"
        //     }
        // })
        //     .skip(0)
        //     .limit(5)
        //     .lean();

        const query = {
            isDeleted: false,
            [searchField]: {
                $regex: `^${escapeRegex(searchQuery)}`,
                $options: "i"
            }
        };

        const searchResult = await Admin.find(query)
            .select("username email role isActive createdAt")
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        if (searchResult.length === 0) {
            return {
                message: "Admin not found",
                data: {
                    success: false
                }
            };
        }

        return {
            message: "Admins successfully found",
            data: {
                success: true,
                searchResult
            }
        };
    } catch (err) {
        console.error(
            "Error occurred while searching the admin",
            err
        );

        return {
            message: "Error occurred while searching the admin",
            data: {
                success: false
            }
        };
    }
};

// ANALYTICS OFF
// export const getAnalyticsStatsFromDB = async (range, refreshing = false) => {
//     try{
//         const cacheKey = `admin:analytics`;
//         if(refreshing){
//             await redis.del(cacheKey);
//         }
//         const cachedData = await redis.get(cacheKey);
//         if (cachedData) {
//             return JSON.parse(cachedData);
//         }
//
//          const {
//             startDate,
//             endDate,
//             previousStartDate,
//             previousEndDate,
//         } = getDateRange(range);
//
//         const currentMetrics = await getUserMetrics(
//             startDate,
//             endDate
//         );
//
//         const previousMetrics = await getUserMetrics(
//             previousStartDate,
//             previousEndDate
//         );
//
//         const engagementGrowth =
//             previousMetrics.activeUsers === 0
//                 ? 0
//                 : (
//                     (
//                         currentMetrics.activeUsers -
//                         previousMetrics.activeUsers
//                     ) /
//                     previousMetrics.activeUsers
//                 ) * 100;
//
//         const testCompletionRate = await getTestCompletionRate(range);
//         const averageBandScore = await getAverageIELTSBandScores(range);
//
//         const serverMetrics = metricsService.getMetrics();
//
//         await redis.set(cacheKey, JSON.stringify({
//            message: "Analytics stats retrieved successfully",
//
//             data: {
//                 success: true,
//
//                 current: currentMetrics,
//
//                 previous: previousMetrics,
//
//                 engagementGrowth: Number(
//                     engagementGrowth.toFixed(2)
//                 ),
//
//                 averageSessionDuration: (await getAverageSessionDuration()).averageDurationFormatted,
//
//                 completionRate: Number(testCompletionRate[0]?.completionRate.toFixed(2)) ?? 0,
//                 totalCompleted: Number(testCompletionRate[0]?.totalCompleted) ?? 0,
//
//                 readingAverageBandScore: Number(averageBandScore?.readingResult?.averageBandScore.toFixed(1)),
//                 listeningAverageBandScore: Number(averageBandScore?.listeningResult?.averageBandScore.toFixed(1)),
//                 writingAverageBandScore: Number(averageBandScore?.writingResult?.averageBandScore.toFixed(1)),
//                 overallAverageResult: Number(averageBandScore?.overallAverageResult.toFixed(1)),
//
//                 server: serverMetrics
//             },
//         }), "EX", 300);
//
//         return {
//             message: "Analytics stats retrieved successfully",
//
//             data: {
//                 success: true,
//
//                 current: currentMetrics,
//
//                 previous: previousMetrics,
//
//                 engagementGrowth: Number(
//                     engagementGrowth.toFixed(2)
//                 ),
//
//                 averageSessionDuration: (await getAverageSessionDuration()).averageDurationFormatted,
//
//                 completionRate: Number(testCompletionRate[0]?.completionRate.toFixed(2)) ?? 0,
//                 totalCompleted: Number(testCompletionRate[0]?.totalCompleted) ?? 0,
//
//                 readingAverageBandScore: Number(averageBandScore?.readingResult?.averageBandScore.toFixed(1)),
//                 listeningAverageBandScore: Number(averageBandScore?.listeningResult?.averageBandScore.toFixed(1)),
//                 writingAverageBandScore: Number(averageBandScore?.writingResult?.averageBandScore.toFixed(1)),
//                 overallAverageResult: Number(averageBandScore?.overallAverageResult.toFixed(1)),
//
//                 server: serverMetrics
//             },
//         };
//     }catch(err){
//         console.error("Error on getAnalyticsFromDB:", err);
//         return {
//             message: "Error occurred while getting analytics stats",
//             data: {
//                 success: false
//             }
//         }
//     }
// }

// ACTIVITY LOGS OFF
// export const getActivityLogsFromDB = async (adminId, page, limit, refreshing = false) => {
//     try{
//         const cacheKey = `admin:activityLogs:page=${page}:limit=${limit}`;
//         console.log(refreshing)
//         if(refreshing){
//             await redis.del(cacheKey)
//         }
//         const cachedData = await redis.get(cacheKey);
//         if (cachedData) {
//             return JSON.parse(cachedData);
//         }
//
//         const [admin, activityLogs] = await Promise.all([
//             Admin.findOne({_id: adminId, isDeleted: false, isActive: true}).lean(),
//             ActivityLog.find({}).sort({ createdAt: -1 })
//                 .skip((page - 1) * limit)
//                 .limit(limit)
//                 .lean()
//         ]);
//
//         if(!admin){
//             return{
//                 message: "Admin not found",
//                 data: {
//                     success: false
//                 }
//             }
//         }
//
//         if(activityLogs.length === 0){
//             return{
//                 message: "Activity logs not found",
//                 data: {
//                     success: false
//                 }
//             }
//         }
//
//         await redis.set(cacheKey, JSON.stringify({
//             message: "Activity logs found successfully",
//             data: {
//                 success: true,
//                 activityLogs
//             }
//         }), "EX", 300);
//
//         return {
//             message: "System logs found successfully",
//             data: {
//                 success: true,
//                 activityLogs
//             }
//         }
//     }catch(err){
//         console.error("Error on getActivityLogsFromDB:", err);
//         return {
//             message: "Error occurred while getting activity logs",
//             data: {
//                 success: false
//             }
//         }
//     }
// }

// ACTIVITY LOGS OFF
// export const searchActivityLogFromDB = async (adminId, searchQuery, page, limit) => {
//     try{
//         // console.log("Receiving query:", searchQuery);
//         const reverseActionText = (actionStr) => {
//             if (!actionStr) return "";
//
//             return actionStr
//                 .trim()
//                 .toLowerCase()
//                 .replace(/\s+/g, "_");
//         };
//
//         searchQuery = reverseActionText(searchQuery);
//
//         // console.log("Action query:", searchQuery);
//
//         const query = {
//             ["action"]: {
//                 $regex: `^${escapeRegex(searchQuery)}`,
//                 $options: "i"
//             }
//         };
//
//         const [admin, searchResult] = await Promise.all([
//             Admin.findById(adminId).lean(),
//             ActivityLog.find(query).skip((page - 1) * limit)
//                 .limit(limit)
//                 .lean()
//         ]);
//
//         if(!admin){
//             return {
//                 message: "Admin not found",
//                 data: {
//                     success: false
//                 }
//             }
//         }
//
//         if(searchResult.length === 0){
//             return {
//                 message: "Activity Logs not found",
//                 data: {
//                     success: false
//                 }
//             }
//         }
//         // console.log("Search result:", searchResult);
//
//         return {
//             message: "Activity Logs found successfully",
//             data: {
//                 success: true,
//                 searchResult
//             }
//         }
//     }catch(err){
//         console.error("Error on searchActivityLogFromDB:", err);
//         return {
//             message: "Error occurred while searching activity log",
//             data: {
//                 success: false
//             }
//         }
//     }
// }

export const getReadingTestPreviewFromDB = async (adminId, testId) => {
    try{
        const [admin, readingTestPreview] = await Promise.all([
            Admin.findOne({_id: adminId, isActive: true, isDeleted: false}).lean(),
            ReadingTest.findOne({_id: testId, isLatestVersion: true, isDeleted: false}).lean()
        ]);

        if(!admin){
            return {
                message: "Admin not found or inactivated",
                data: {
                    success: false
                }
            }
        }

        if(!readingTestPreview){
            return {
                message: "Reading test not found or deleted",
                data: {
                    success: false
                } 
            }
        }

        return {
            message: "Reading test for preview successfully found",
            data: {
                success: true,
                readingTest: readingTestPreview
            }
        }
    }catch(err){
        console.error("Error on getReadingTestPreviewFromDB():", err);
        return {
            message: "Error occurred while getting reading test preview",
            data: {
                success: false
            }
        }
    }
}

export const getListeningTestPreviewFromDB = async (adminId, testId) => {
    try{
        const [admin, listeningTestPreview] = await Promise.all([
            Admin.findOne({_id: adminId, isActive: true, isDeleted: false}).lean(),
            ListeningTest.findOne({_id: testId, isLatestVersion: true, isDeleted: false}).lean()
        ]);

        if(!admin){
            return {
                message: "Admin not found or inactivated",
                data: {
                    success: false
                }
            }
        }

        if(!listeningTestPreview){
            return {
                message: "Listening test not found or deleted",
                data: {
                    success: false
                } 
            }
        }

        return {
            message: "Listening test for preview successfully found",
            data: {
                success: true,
                listeningTest: listeningTestPreview
            }
        }
    }catch(err){
        console.error("Error on getListeningTestPreviewFromDB():", err);
        return {
            message: "Error occurred while getting listening test preview",
            data: {
                success: false
            }
        }
    }
}
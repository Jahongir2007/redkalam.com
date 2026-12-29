import { Essay } from '../models/essay.model.js';
import { User } from '../models/user.model.js';
import { Leaderboard } from '../models/leaderboard.model.js';
import PDFDocument from "pdfkit";
import { AnonymousEssay } from '../models/anonymousessay.model.js';
import { ReadingTest } from '../models/reading.model.js';
import { redisConnection } from '../../src/config/redis.js';
import { ReadingTestResult } from '../models/readingtestresult.model.js';
import { ListeningTest } from '../models/listening.model.js';
import { ListeningTestResult } from '../models/listeningtestresult.model.js';
import crypto from "crypto";
// ANALYTICS OFF
// import { AnalyticsSession } from "../models/analyticssession.model.js";
import { escapeRegex } from "../helpers/search.helper.js";
import { listeningBand, academicReadingBand } from '../helpers/band.helper.js';

const redis = redisConnection;

const STUDENT_VISIBLE_TEST = { status: "published", isDeleted: false, isLatestVersion: true };
const STUDENT_READING_FIELDS = "-questionGroups.questions.answer";
const STUDENT_LISTENING_FIELDS = "-questionGroups.questions.answer -parts.transcript";

export const essayFeedbackSave = async (userId, topic, essay, aiResponse) => {
    try {
        const userExists = await User.findById(userId).lean();

        if (!userExists) {
            return {
                message: 'User does not exist',
                data: {
                    success: false,
                }
            };
        }

        const newEssayEvaluation = new Essay({
            userId, topic, essay, result: aiResponse
        });

        await newEssayEvaluation.save();

        const userPreviousBestScore = await Leaderboard.findOne({ userId });

        if (!userPreviousBestScore) {
            const newBestScore = new Leaderboard({
                userId, username: userExists.username, bestEssayId: newEssayEvaluation._id, bestScore: aiResponse.overall,
            })

            await newBestScore.save();
        } else {
            if (userPreviousBestScore.bestScore >= aiResponse.overall) {
                return {
                    message: `Essay feedback successfully saved.`,
                    data: {
                        success: true,
                        newEssayId: newEssayEvaluation._id
                    }
                };
            } else {
                await Leaderboard.findOneAndUpdate({ userId }, { bestEssayId: newEssayEvaluation._id, bestScore: aiResponse.overall }, { new: true });

                return {
                    message: `Essay feedback successfully saved.`,
                    data: {
                        success: true,
                        newEssayId: newEssayEvaluation._id
                    }
                };
            }
        }

        return {
            message: `Essay feedback successfully saved.`,
            data: {
                success: true,
                newEssayId: newEssayEvaluation._id
            }
        };
    } catch (err) {
        console.error("Error on essayFeedbackSave", err);
    }
}

export const essayAnonymousFeedbackSave = async (topic, essay, aiResponse) => {
    try {
        // const userExists = await User.findById(userId).lean();

        // if (!userExists) {
        //     return {
        //         message: 'User does not exist',
        //         data: {
        //             success: false,
        //         }
        //     };
        // }

        const newAnonymousEssayEvaluation = new AnonymousEssay({
            topic, essay, result: aiResponse
        });

        await newAnonymousEssayEvaluation.save();

        // const userPreviousBestScore = await Leaderboard.findOne({ userId });

        // if(!userPreviousBestScore) {
        //     const newBestScore = new Leaderboard({
        //         userId, username: userExists.username, bestEssayId: newEssayEvaluation._id, bestScore: aiResponse.overall,
        //     })

        //     await newBestScore.save();
        // }else{
        //     if(userPreviousBestScore.bestScore >= aiResponse.overall) {
        //         return {
        //             message: `Essay feedback successfully saved.`,
        //             data: {
        //                 success: true,
        //                 newEssayId: newEssayEvaluation._id
        //             }
        //         };
        //     }else{
        //         await Leaderboard.findOneAndUpdate({userId}, {bestEssayId: newEssayEvaluation._id, bestScore: aiResponse.overall}, {new: true});

        //         return {
        //             message: `Essay feedback successfully saved.`,
        //             data: {
        //                 success: true,
        //                 newEssayId: newEssayEvaluation._id
        //             }
        //         };
        //     }
        // }

        return {
            message: `Essay feedback successfully saved.`,
            data: {
                success: true,
                newEssayId: newAnonymousEssayEvaluation._id
            }
        };
    } catch (err) {
        console.error("Error on essayAnonymousFeedbackSave", err);
    }
}

export const getUserEssayAndFeedbackById = async (userId, limit, page) => {
    try {
        const user = await User.findById(userId).lean();
        if (!user) {
            return {
                message: 'User not found',
                data: {
                    success: false,
                }
            }
        }

        const userEssay = await Essay.find({ userId }).sort({ createdAt: -1 }).limit(limit).skip((page - 1) * limit).lean();
        if (userEssay.length === 0) {
            return {
                message: 'Essay not found',
                data: {
                    success: false,
                }
            }
        }

        return {
            message: 'Essays and feedbacks successfully found.',
            data: {
                success: true,
                userEssay
            }
        };
    } catch (err) {
        console.error("Error on getUserEssayAndFeedbackById", err);
    }
}

export const getEssayFeedbackByIdFromDb = async (userId, essayId) => {
    try {
        const essayAndEssayFeedback = await Essay.findOne({
            _id: essayId,
            userId
        }).lean();

        if (!essayAndEssayFeedback) {
            return {
                message: 'Essay not found',
                data: {
                    success: false,
                }
            }
        }

        return {
            message: 'Essays feedback successfully found.',
            data: {
                success: true,
                essayAndEssayFeedback
            }
        }
    } catch (err) {
        console.error("Error on getEssayFeedbackByIdFromDb", err);
    }
}

export const getUserIELTSScores = async (userId) => {
    try {
        // const userIELTSScores = await Essay.find({userId}).lean();

        const THIRTY_DAYS_AGO = new Date();

        THIRTY_DAYS_AGO.setDate(THIRTY_DAYS_AGO.getDate() - 30);

        const userIELTSScores = await Essay.find({
            userId,
            createdAt: {
                $gte: THIRTY_DAYS_AGO
            }
        })
            .select("result.overall createdAt")
            .sort({ createdAt: 1 })
            .lean();

        if (userIELTSScores.length === 0) {
            return {
                message: 'IELTS scores not found',
                data: {
                    success: false,
                }
            }
        }

        return {
            message: 'IELTS scores successfully found.',
            data: {
                success: true,
                scores: userIELTSScores
            }
        }
    } catch (err) {
        console.error("Error on getUserIELTSScores", err);
    }
}

export const getLeaderBoardFromDb = async () => {
    try {
        const leaderboard = await Leaderboard.find().lean().select("username bestScore").sort({ bestScore: -1 }).limit(10);
        if (leaderboard.length === 0) {
            return {
                message: 'Leaderboard not found',
                data: {
                    success: false,
                }
            }
        }

        return {
            message: 'Leaderboard successfully found.',
            data: {
                success: true,
                leaderboard
            }
        }
    } catch (err) {
        console.error("Error on getLeaderBoardFromDb", err);
        return {
            message: `Error on getting leader board from Db: ${err}`,
            data: {
                success: false,
            }
        };
    }
}

export const getEssayFeedbackFromDbForPDFFile = async (userId, essayId) => {
    try {
        const essayFeedback = await Essay.findOne({
            _id: essayId,
            userId
        }).lean();

        if (!essayFeedback) {
            return {
                message: 'Essay feedback not found',
                data: {
                    success: false,
                }
            }
        }

        const doc = new PDFDocument();

        const chunks = [];

        doc.on("data", chunk => chunks.push(chunk));

        const pdfBuffer = await new Promise((resolve, reject) => {
            doc.on("end", () => resolve(Buffer.concat(chunks)));

            doc.on("error", reject);

            // Header
            doc.fontSize(14).text("Topic:", { underline: true });
            doc.fontSize(12).text(essayFeedback.topic);

            doc.moveDown();

            // Essay
            doc.fontSize(14).text("Essay:", { underline: true });
            doc.fontSize(11).text(essayFeedback.essay);

            doc.moveDown();

            // Scores
            doc.fontSize(14).text("Scores:", { underline: true });

            const scores = essayFeedback.result.scores;

            doc.fontSize(12)
                .text(`Overall: ${essayFeedback.result.overall}`)
                .text(`TR: ${scores.TR}`)
                .text(`CC: ${scores.CC}`)
                .text(`LR: ${scores.LR}`)
                .text(`GRA: ${scores.GRA}`);

            doc.moveDown();

            // Feedback
            doc.fontSize(14).text("Feedback:", { underline: true });

            const feedback = essayFeedback.result.feedback;

            for (const key in feedback) {
                doc.moveDown(0.5);
                // doc.fontSize(12).text(`${key}:`, { bold: true });
                // doc.fontSize(11).text(feedback[key]);

                doc.font("Helvetica-Bold").text(`${key}:`);
                doc.font("Helvetica").text(feedback[key]);
            }

            doc.moveDown();

            // Annotated issues
            doc.fontSize(14).text("Annotated Issues:", { underline: true });

            essayFeedback.result.annotated_issues.forEach((issue, i) => {
                doc.moveDown(0.5);

                doc.fontSize(11).text(`${i + 1}. Quote: ${issue.quote}`);
                doc.text(`Issue: ${issue.issue}`);
                doc.text(`Suggestion: ${issue.suggestion}`);
            });

            doc.moveDown();

            // Summary
            doc.fontSize(14).text("Summary:", { underline: true });
            doc.fontSize(11).text(essayFeedback.result.summary);

            doc.moveDown();

            // Next Steps
            doc.fontSize(14).text("Next Steps:", { underline: true });

            essayFeedback.result.next_steps.forEach((step, i) => {
                doc.fontSize(11).text(`${i + 1}. ${step}`);
            });

            doc.end();
        });

        return pdfBuffer;
    } catch (err) {
        console.error("Error on getEssayFeedbackFromDbForPDFFile", err);
    }
}

export const getReadingTestsFromDB = async (page, limit) => {
    try {
        console.log("Function executed");

        const key = `user:reading:tests:page=${page}:limit=${limit}`;
        console.log(key);

        const cacheData = await redis.get(key);
        if (cacheData) {
            return JSON.parse(cacheData);
        }

        const readingTests = await ReadingTest.find(STUDENT_VISIBLE_TEST)
            .select(STUDENT_READING_FIELDS)
            .sort({ createdAt: - 1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        if (readingTests.length === 0) {
            await redis.set(key, JSON.stringify({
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

        await redis.set(key, JSON.stringify({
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

    } catch (err) {
        console.error("Error on getReadingTestFromDB", err);
        return {
            message: "Error occured while getting reading tests",
            data: {
                success: false
            }
        }
    }
}

export const getReadingTestAndQuestionsFromDB = async (testId) => {
    try {
        const cacheKey = `reading:test:solve:${testId}`
        const cacheData = await redis.get(cacheKey);

        if (cacheData) {
            return JSON.parse(cacheData);
        }

        const readingTest = await ReadingTest.findById(testId)
            .where({ status: "published", isDeleted: false, isLatestVersion: true })
            .select("-questionGroups.questions.answer")
            .lean();

        if (!readingTest) {
            return {
                message: "Reading test not found",
                data: {
                    success: false
                }
            }
        }

        await redis.set(cacheKey, JSON.stringify({
            message: "Reading test successfully found",
            data: {
                success: true,
                readingTest
            }
        }), "EX", 300);

        return {
            message: "Reading test successfully found",
            data: {
                success: true,
                readingTest
            }
        }

    } catch (err) {
        console.error("Error on getReadingTestQuestionsFromDB", err);
        return {
            message: "Error occured while getting reading test questions",
            data: {
                success: false
            }
        }
    }
}

export const getReadingTestAnswersAndCompareWithUserAnswers = async (userId, testId, userAnswers = {}) => {
    try {
        const user = await User.findById(userId).lean();

        if (!user) {
            return {
                message: "User not found!",
                data: {
                    success: false
                }
            }
        }

        const readingTest = await ReadingTest.findById(testId)
            .where({
                status: "published",
                isDeleted: false
            })
            .lean();
        if (!readingTest) {
            return {
                message: "Reading test not found",
                data: {
                    success: false
                }
            }
        }

        let score = 0;
        let userScore = [];
        let totalQuestions = 0;

        for (const group of readingTest.questionGroups) {
            for (const question of group.questions) {
                totalQuestions++;
                const userAnswer = userAnswers[question.number];

                const normalizedUserAnswer = userAnswer?.trim().toUpperCase() ?? "";
                const normalizedCorrectAnswer = question.answer.trim().toUpperCase();

                const isCorrect = normalizedUserAnswer === normalizedCorrectAnswer;

                if (isCorrect) {
                    score++;
                }

                userScore.push({
                    number: question.number,
                    correct: isCorrect,
                    userAnswer: normalizedUserAnswer,
                    correctAnswer: normalizedCorrectAnswer
                });
            }
        }

        // function getAcademicReadingBand(score) {
        //     if (score >= 39) return 9.0;
        //     if (score >= 37) return 8.5;
        //     if (score >= 35) return 8.0;
        //     if (score >= 33) return 7.5;
        //     if (score >= 30) return 7.0;
        //     if (score >= 27) return 6.5;
        //     if (score >= 23) return 6.0;
        //     if (score >= 19) return 5.5;
        //     if (score >= 15) return 5.0;
        //     if (score >= 13) return 4.5;
        //     if (score >= 10) return 4.0;
        //     if (score >= 8) return 3.5;
        //     if (score >= 6) return 3.0;
        //     if (score >= 4) return 2.5;
        //     if (score >= 2) return 2.0;
        //     if (score >= 1) return 1.0;
        //     return 0.0;
        // }


        const userResult = new ReadingTestResult({
            user: userId,
            readingTest: testId,
            score,
            totalQuestions,
            percentage: Math.ceil((Number(score) / Number(totalQuestions)) * 100),
            answers: userScore,
            bandScore: academicReadingBand(score, totalQuestions)
        });

        await userResult.save();

        return {
            message: "User answers successfully submitted and checked",
            data: {
                success: true,
                userScore: Number(score),
                userResult: userScore,
                totalQuestions,
                IELTSBandScore: academicReadingBand(score, totalQuestions)
            }
        }
    } catch (err) {
        console.error("Error on getReadingTestAnswersAndCompareWithUserAnswers", err);
        return {
            message: "Error occured while calculating user result",
            data: {
                success: false
            }
        }
    }
}

export const getUserReadingTestResultsFromDB = async (userId, limit, page) => {
    try {
        const user = await User.findById(userId).lean();

        if (!user) {
            return {
                message: "User not found",
                data: {
                    success: false
                }
            }
        }

        console.log("Fetching from MongoDB...");

        const userReadingTestResults = await ReadingTestResult.find({ user: userId })
            .populate("readingTest", "title")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        if (userReadingTestResults.length === 0) {
            return {
                message: "User reading test not found",
                data: {
                    success: false
                }
            }
        }

        // console.log(userReadingTestResults);

        return {
            message: "User reading test results found",
            data: {
                success: true,
                userReadingTestResults
            }
        }
    } catch (err) {
        console.error("Error on getUserReadingTestResultsFromDB", err);
        return {
            message: "Error occured while getting user reading test results",
            data: {
                success: false
            }
        }
    }
}

export const searchReadingTestFromDB = async (searchQuery, limit, page) => {
    try {
        const searchResult = await ReadingTest.find({ 
            ...STUDENT_VISIBLE_TEST,
            title: { $regex: escapeRegex(searchQuery), $options: 'i' },   
        })
            .select(STUDENT_READING_FIELDS)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        if (searchResult.length === 0) {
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
    } catch (err) {
        console.error("Error on searchReadingTestFromDB", err);
        return {
            message: "Error occured while searching reading test",
            data: {
                success: false
            }
        }
    }
}

export const getListeningTestsFromDB = async (limit, page) => {
    try{
        const cacheKey = `user:listening:tests:page=${page}:limit=${limit}`;
        const cacheData = await redis.get(cacheKey);
        if(cacheData){
            return JSON.parse(cacheData);
        }

        const listeningTests = await ListeningTest.find({ isDeleted: false, isLatestVersion: true, status: "published" })
            .select(STUDENT_LISTENING_FIELDS)
            .sort({ createdAt: - 1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        if(listeningTests.length === 0){
            await redis.set(cacheKey, JSON.stringify({
                message: "Listening tests not found",
                data: {
                    success: false
                }
            }), "EX", 3);

            return {
                message: "Listening tests not found",
                data: {
                    success: false
                }
            }
        }

        await redis.set(cacheKey, JSON.stringify({
            message: "Listening tests found",
            data: {
                success: true,
                listeningTests
            }
        }), "EX", 300);

        return {
            message: "Listening tests found",
            data: {
                success: true,
                listeningTests
            }
        }
    }catch(err){
        console.error("Error on getListeningTestsFromDB", err);
        return {
            message: "Error occured while getting Listening tests",
            data: {
                success: false
            }
        }
    }
}

export const getListeningTestQuestionsAndAnswers = async (testId) => {
    try{
        const cacheKey = `listening:test:solve:${testId}`;
        const cacheData = await redis.get(cacheKey);

        if(cacheData){
            return JSON.parse(cacheData);
        }

        const listeningTest = await ListeningTest.findById(testId)
            .where({ status: "published", isDeleted: false, isLatestVersion: true })
            .select(STUDENT_LISTENING_FIELDS)
            .lean();

        if(!listeningTest){
            return {
                message: "Listening test not found",
                data: {
                    success: false
                }
            }
        }

        await redis.set(cacheKey, JSON.stringify({message: "Listening test successfully found",
            data: {
                success: true,
                listeningTest
            }
        }), "EX", 300);

        return {
            message: "Listening test successfully found",
            data: {
                success: true,
                listeningTest
            }
        }
    }catch(err){
        console.error("Error on getListeningTestQuestionsAndAnswers", err);
        return {
            message: "Error occured while getting Listening test questions",
            data: {
                success: false
            }
        }
    }
}

export const getListeningTestAnswersAndCompareWithAnswers = async (userId, testId, userAnswers) => {
    try{
        const listeningTest = await ListeningTest.findById(testId)
            .where({
                status: "published",
                isDeleted: false
            })
            .lean();

        if(!listeningTest){
            return {
                message: "Listening test not found",
                data: {
                    success: false
                }
            }
        }

        const user = await User.findById(userId).lean();
        if(!user){
            return {
                message: "User not found",
                data: {
                    success: false
                }
            }
        }

        let score = 0;
        let userScore = [];
        let totalQuestions = 0;

        for (const group of listeningTest.questionGroups) {
            for (const question of group.questions) {
                totalQuestions++;
                const userAnswer = userAnswers[question.number];

                const normalizedUserAnswer = userAnswer?.trim().toUpperCase() ?? "";
                const normalizedCorrectAnswer = question.answer.trim().toUpperCase();

                const isCorrect = normalizedUserAnswer === normalizedCorrectAnswer;

                if (isCorrect) {
                    score++;
                }

                userScore.push({
                    number: question.number,
                    correct: isCorrect,
                    userAnswer: normalizedUserAnswer,
                    correctAnswer: normalizedCorrectAnswer
                });
            }
        }

        // function getAcademicReadingBand(score) {
        //     if (score >= 39) return 9.0;
        //     if (score >= 37) return 8.5;
        //     if (score >= 35) return 8.0;
        //     if (score >= 33) return 7.5;
        //     if (score >= 30) return 7.0;
        //     if (score >= 27) return 6.5;
        //     if (score >= 23) return 6.0;
        //     if (score >= 19) return 5.5;
        //     if (score >= 15) return 5.0;
        //     if (score >= 13) return 4.5;
        //     if (score >= 10) return 4.0;
        //     if (score >= 8) return 3.5;
        //     if (score >= 6) return 3.0;
        //     if (score >= 4) return 2.5;
        //     if (score >= 2) return 2.0;
        //     if (score >= 1) return 1.0;
        //     return 0.0;
        // }



        const userResult = new ListeningTestResult({
            user: userId,
            listeningTest: testId,
            score,
            totalQuestions,
            percentage: Math.ceil((Number(score) / Number(totalQuestions)) * 100),
            answers: userScore,
            bandScore: listeningBand(score, totalQuestions)
        });

        await userResult.save();

        return {
            message: "User answers successfully submitted and checked",
            data: {
                success: true,
                userScore: Number(score),
                userResult: userScore,
                totalQuestions,
                IELTSBandScore: listeningBand(score, totalQuestions)
            }
        }
    }catch(err){
        console.error("Error on getListeningTestAnswersAndCompareWithAnswers", err);
        return {
            message: "Error occured while checking Listening test answers",
            data: {
                success: false
            }
        }
    }
}

export const getUserListeningTestResultsFromDB = async (userId, limit, page) => {
    try{
        const user = await User.findById(userId).lean();

        if(!user){
            return {
                message: "User not found",
                data: {
                    success: false
                }
            }
        }

        const userListeningTestResults = await ListeningTestResult.find({
            user: userId
        }).populate("listeningTest", "title")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        if(userListeningTestResults.length === 0){
            return {
                message: "User listening test not found",
                data: {
                    success: false
                }
            }
        }

        return {
            message: "User listening test results found",
            data: {
                success: true,
                userListeningTestResults
            }
        }
    }catch(err){
        console.error("Error on getUserListeningTestResultsFromDB", err);
        return {
            message: "Error occured while getting user listening test results",
            data: {
                success: false
            }
        }
    }
}

export const searchListeningTestFromDB = async (searchQuery, limit, page) => {
    try{
        const searchResult = await ListeningTest.find({
            ...STUDENT_VISIBLE_TEST,
            title: { $regex: escapeRegex(searchQuery), $options: 'i' },    
        })
            .select(STUDENT_LISTENING_FIELDS)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        if (searchResult.length === 0) {
            console.log("Not found")
            return {
                message: "Listening test not found",
                data: {
                    success: false
                }
            }
        }

        console.log(searchResult);

        return {
            message: "Listening test successfully found",
            data: {
                success: true,
                searchResult
            }
        }
    }catch(err){
        console.error("Error on searchListeningTestFromDB", err);
        return {
            message: "Error occured while searching listening tests",
            data: {
                success: false
            }
        }
    }
}

export const getUserSolvedReadingTestFeedbackFromDB = async (userId, testId) => {
    try{
        const readingTestFeedback = await ReadingTestResult
        .findOne({
            _id: testId,
            user: userId
        })
        .populate("readingTest")
        .lean();

        if(!readingTestFeedback){
            return {
                message: "Reading test feedback not found",
                data: {
                    success: false
                }
            }
        }

        return {
            message: "Reading test feedback successfully found",
            data: {
                success: true,
                readingTestFeedback
            }
        }
    }catch(err){
        console.error("Error on getUserSolvedReadingTestFeedbackFromDB", err);
        return {
            message: "Error occured while getting user reading test feedback",
            data: {
                success: false
            }
        }
    }
}

export const getUserSolvedListeningTestFeedbackFromDB = async (userId, testId) => {
    try{
        const listeningTestFeedback = await ListeningTestResult
        .findOne({
            _id: testId,
            user: userId
        })
        .populate("listeningTest")
        .lean();

        if(!listeningTestFeedback){
            return {
                message: "Listening test feedback not found",
                data: {
                    success: false
                }
            }
        }

        return {
            message: "Listening test feedback successfully found",
            data: {
                success: true,
                listeningTestFeedback
            }
        }
    }catch(err){
        console.error("Error on getUserSolvedListeningTestFeedbackFromDB", err);
        return {
            message: "Error occured while getting user listening test feedback",
            data: {
                success: false
            }
        }
    }
}

// ANALYTICS OFF
// const SESSION_TIMEOUT = 30 * 60 * 1000;
// const ACTIVITY_UPDATE_INTERVAL = 2 * 60 * 1000;
//
// export const ANONYMOUS_COOKIE = "anonymous_id";
// export const SESSION_COOKIE = "analytics_session_id";
//
// export const getOrCreateAnalyticsSession = async (req, res) => {
//     let anonymousId = req.cookies?.[ANONYMOUS_COOKIE];
//
//     // Create anonymous ID if it doesn't exist
//     if (!anonymousId) {
//         anonymousId = crypto.randomUUID();
//
//         res.cookie(ANONYMOUS_COOKIE, anonymousId, {
//             httpOnly: true,
//             secure: process.env.NODE_ENV === "production",
//             sameSite: "lax",
//             maxAge: 365 * 24 * 60 * 60 * 1000,
//         });
//     }
//
//     const now = new Date();
//
//     let sessionId = req.cookies?.[SESSION_COOKIE];
//
//     let session = null;
//
//     if (sessionId) {
//         session = await AnalyticsSession.findOne({
//             sessionId,
//             isActive: true,
//         });
//     }
//
//     // No active session → create one
//     if (!session) {
//         sessionId = crypto.randomUUID();
//
//         session = await AnalyticsSession.create({
//             sessionId,
//             userId: req?.user?.userId ?? null,
//             anonymousId,
//             startedAt: now,
//             lastActivityAt: now,
//             isActive: true,
//             userAgent: req.headers["user-agent"],
//             ip: req.ip,
//         });
//
//         res.cookie(SESSION_COOKIE, sessionId, {
//             httpOnly: true,
//             secure: process.env.NODE_ENV === "production",
//             sameSite: "lax",
//             maxAge: 24 * 60 * 60 * 1000,
//         });
//
//         return {
//             session,
//             sessionId,
//             anonymousId,
//             created: true,
//         };
//     }
//
//     // Existing session
//     const inactivity =
//         now.getTime() - session.lastActivityAt.getTime();
//
//     // Session expired
//     if (inactivity > SESSION_TIMEOUT) {
//         session.isActive = false;
//         session.endedAt = session.lastActivityAt;
//
//         session.durationSeconds = Math.floor(
//             (
//                 session.endedAt.getTime() -
//                 session.startedAt.getTime()
//             ) / 1000
//         );
//
//         await session.save();
//
//         sessionId = crypto.randomUUID();
//
//         session = await AnalyticsSession.create({
//             sessionId,
//             userId: req?.user?.userId ?? null,
//             anonymousId,
//             startedAt: now,
//             lastActivityAt: now,
//             isActive: true,
//             userAgent: req.headers["user-agent"],
//             ip: req.ip,
//         });
//
//         res.cookie(SESSION_COOKIE, sessionId, {
//             httpOnly: true,
//             secure: process.env.NODE_ENV === "production",
//             sameSite: "lax",
//             maxAge: 24 * 60 * 60 * 1000,
//         });
//
//         return {
//             session,
//             sessionId,
//             anonymousId,
//             created: true,
//         };
//     }
//
//     // Update activity only every 2 minutes
//     if (inactivity > ACTIVITY_UPDATE_INTERVAL) {
//         session.lastActivityAt = now;
//         await session.save();
//     }
//
//     return {
//         session,
//         sessionId,
//         anonymousId,
//         created: false,
//     };
// };
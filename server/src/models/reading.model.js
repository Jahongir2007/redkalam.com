import mongoose from 'mongoose';
import { clearTestCaches } from '../helpers/cache.helper.js';

const QuestionSchema = new mongoose.Schema({
    number: Number,
    text: String,
    answer: String
}, { _id: false });

const QuestionGroupSchema = new mongoose.Schema({
    id: Number,

    type: {
        type: String,
        required: true
    },

    instruction: String,

    questions: [QuestionSchema]
}, { _id: false });

const PassageSchema = new mongoose.Schema({
    id: Number,
    title: String,
    text: String
}, { _id: false });

const ReadingTestSchema = new mongoose.Schema(
{
    title: {
        type: String,
        required: true,
        // unique: true,
        trim: true,
    },

    status: {
        type: String,
        enum: [
            "draft",
            "review",
            "published"
        ],
        default: "draft"
    },

    passages: [PassageSchema],

    questionGroups: [QuestionGroupSchema],
    questionsCount: Number,

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Admin",
        required: true
    },

    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Admin"
    },

    publishedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Admin"
    },

    testId: {
        type: String,
        required: true
    },

    version: {
        type: Number,
        required: true
    },

    isLatestVersion: {
        type: Boolean,
        default: true
    },

    isDeleted: {
        type: Boolean,
        default: false
    }
},
{
    timestamps: true,
    optimisticConcurrency: true
});

ReadingTestSchema.index({
    title: "text"
});

ReadingTestSchema.index(
    { testId: 1, version: 1 },
    { unique: true }
);

ReadingTestSchema.post(["save", "updateOne", "updateMany", "findOneAndUpdate", "deleteOne", "deleteMany"], () => clearTestCaches("reading"));

export const ReadingTest = mongoose.model("ReadingTest", ReadingTestSchema);
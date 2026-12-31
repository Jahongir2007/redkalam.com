import mongoose from 'mongoose';
import { clearTestCaches } from '../helpers/cache.helper.js';

// 1. Sub-Schema for Individual Questions inside a Group
const QuestionItemSchema = new mongoose.Schema({
    number: {
        type: Number,
        required: true
    },
    text: {
        type: String,
        default: "" // Optional text stem or reference label
    },
    answer: {
        type: String,
        required: true,
        uppercase: true, // Auto-sanitizes entries to match your frontend .toUpperCase() transformation
        trim: true
    }
}, { _id: false }); // Prevents Mongoose from creating internal object IDs for every question sub-row

// 2. Sub-Schema for Question Blocks/Groups (e.g., FITB, MCQ)
const QuestionGroupSchema = new mongoose.Schema({
    id: { 
        type: Number, 
        required: true // Keeps track of your frontend Date.now() IDs if needed
    },
    type: {
        type: String,
        required: true,
        enum: ["FITB", "Multiple Choice", "Matching"] // Add any custom layout types you expand into
    },
    instruction: {
        type: String,
        required: true
    },
    questions: [QuestionItemSchema]
}, { _id: false });

// 3. Sub-Schema for Audio Sections (Left Panel)
const ListeningPartSchema = new mongoose.Schema({
    id: {
        type: Number,
        required: true
    },
    title: {
        type: String,
        default: ""
    },
    transcript: {
        type: String,
        default: ""
    }
}, { _id: false });

// 4. Master Listening Test Schema
const ListeningTestSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, "A test title is required"],
        trim: true
    },
    youtubeUrl: {
        type: String,
        default: ""
    },
    status: {
        type: String,
        required: true,
        enum: ["draft", "published"],
        default: "draft"
    },
    parts: {
        type: [ListeningPartSchema],
        validate: [arrayLimit, '{PATH} must explicitly contain exactly 4 parts']
    },
    questionGroups: [QuestionGroupSchema],
    questionsCount: {
        type: Number,
        default: 0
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
}, {
    timestamps: true // Automatically gives you createdAt and updatedAt markers
});

ListeningTestSchema.index({
    title: "text"
});

ListeningTestSchema.index(
    { testId: 1, version: 1 },
    { unique: true }
);

// Custom validation helper to guarantee exactly 4 parts are initialized matching the IELTS configuration
function arrayLimit(val) {
    return val.length === 4;
}


ListeningTestSchema.post(["save", "updateOne", "updateMany", "findOneAndUpdate", "deleteOne", "deleteMany"], () => clearTestCaches("listening"));

export const ListeningTest = mongoose.model('ListeningTest', ListeningTestSchema);
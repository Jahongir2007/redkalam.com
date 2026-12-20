import mongoose from 'mongoose';

const ActivityLogSchema = new mongoose.Schema({
    admin: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Admin",
        required: true
    },

    role: {
        type: String,
        enum: [
            "super_admin",
            "content_manager"
        ],
        required: true
    },

    action: {
        type: String,
        required: true
    },

    resourceType: {
        type: String,
        required: true
    },

    resourceId: {
        type: mongoose.Schema.Types.ObjectId
    },

    details: {
        type: mongoose.Schema.Types.Mixed
    },

    // ipAddress: String,

    // userAgent: String
}, {
    timestamps: true
});

export const ActivityLog = mongoose.model("ActivityLog", ActivityLogSchema);
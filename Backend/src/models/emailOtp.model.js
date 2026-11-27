const mongoose = require("mongoose")

const emailOtpSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true
    },
    purpose: {
        type: String,
        enum: ["registration", "password-reset"],
        required: true
    },
    codeHash: {
        type: String,
        required: true
    },
    expiresAt: {
        type: Date,
        required: true
    },
    purgeAt: {
        type: Date,
        required: true
    },
    username: String,
    passwordHash: {
        type: String,
        select: false
    },
    attempts: {
        type: Number,
        default: 0
    },
    sendCount: {
        type: Number,
        default: 1
    },
    sendWindowStartedAt: {
        type: Date,
        required: true
    },
    lastSentAt: {
        type: Date,
        required: true
    }
}, {
    timestamps: true
})

emailOtpSchema.index({ email: 1, purpose: 1 }, { unique: true })
emailOtpSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 })

module.exports = mongoose.model("EmailOtp", emailOtpSchema)

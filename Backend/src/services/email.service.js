const crypto = require("node:crypto")
const emailOtpModel = require("../models/emailOtp.model")
const { sendOtpEmail } = require("./email.service")

const REGISTRATION_OTP_TTL_MS = 2 * 60 * 1000
const PASSWORD_RESET_OTP_TTL_MS = 5 * 60 * 1000
const OTP_RESEND_COOLDOWN_MS = 60 * 1000
const OTP_SEND_WINDOW_MS = 60 * 60 * 1000
const MAX_OTP_SENDS_PER_HOUR = 5
const MAX_OTP_ATTEMPTS = 5

class OtpError extends Error {
    constructor(message, statusCode = 400) {
        super(message)
        this.name = "OtpError"
        this.statusCode = statusCode
    }
}

function generateOtpCode() {
    return String(crypto.randomInt(0, 1000000)).padStart(6, "0")
}

function getOtpHash(email, purpose, code, secret = process.env.JWT_SECRET) {
    if (!secret) {
        throw new Error("JWT_SECRET must be configured to protect email verification codes.")
    }
    const key = crypto.createHmac("sha256", secret).update("prepwise:email-otp:v1").digest()
    return crypto.createHmac("sha256", key).update(`${purpose}:${email}:${code}`).digest("hex")
}

function isOtpExpired(expiresAt, now = new Date()) {
    return new Date(expiresAt).getTime() <= now.getTime()
}

function otpMatches(challenge, code) {
    const expectedHash = Buffer.from(challenge.codeHash, "hex")
    const suppliedHash = Buffer.from(getOtpHash(challenge.email, challenge.purpose, code), "hex")
    return expectedHash.length === suppliedHash.length && crypto.timingSafeEqual(expectedHash, suppliedHash)
}

async function issueOtpChallenge({ email, purpose, username, passwordHash }) {
    const now = new Date()
    const existing = await emailOtpModel.findOne({ email, purpose })
    if (existing?.lastSentAt && now.getTime() - existing.lastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
        const seconds = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now.getTime() - existing.lastSentAt.getTime())) / 1000)
        throw new OtpError(`Please wait ${seconds} seconds before requesting another code.`, 429)
    }

    const sendWindowIsActive = existing?.sendWindowStartedAt &&
        now.getTime() - existing.sendWindowStartedAt.getTime() < OTP_SEND_WINDOW_MS
    if (sendWindowIsActive && existing.sendCount >= MAX_OTP_SENDS_PER_HOUR) {
        throw new OtpError("Too many codes have been requested. Please try again later.", 429)
    }

    const code = generateOtpCode()
    const expiresInMs = purpose === "registration" ? REGISTRATION_OTP_TTL_MS : PASSWORD_RESET_OTP_TTL_MS
    const sendCount = sendWindowIsActive ? existing.sendCount + 1 : 1
    const sendWindowStartedAt = sendWindowIsActive ? existing.sendWindowStartedAt : now
    const values = {
        codeHash: getOtpHash(email, purpose, code),
        expiresAt: new Date(now.getTime() + expiresInMs),
        purgeAt: new Date(now.getTime() + OTP_SEND_WINDOW_MS),
        attempts: 0,
        sendCount,
        sendWindowStartedAt,
        lastSentAt: now
    }

    let challenge
    if (existing) {
        Object.assign(existing, values)
        if (purpose === "registration" && username !== undefined) existing.username = username
        if (purpose === "registration" && passwordHash !== undefined) existing.passwordHash = passwordHash
        challenge = await existing.save()
    } else {
        challenge = await emailOtpModel.create({
            email,
            purpose,
            username,
            passwordHash,
            ...values
        })
    }

    const expiresInMinutes = expiresInMs / 60000
    try {
        await sendOtpEmail({ email, code, purpose, expiresInMinutes })
    } catch (error) {
        // The email never went out, so don't make the user wait out the cooldown
        challenge.lastSentAt = new Date(0)
        challenge.sendCount = Math.max(0, challenge.sendCount - 1)
        await challenge.save().catch(() => {})
        throw error
    }
    return challenge
}

async function verifyOtpChallenge({ email, purpose, code, includePasswordHash = false }) {
    let query = emailOtpModel.findOne({ email, purpose })
    if (includePasswordHash) query = query.select("+passwordHash")
    const challenge = await query

    if (!challenge) {
        throw new OtpError("The code is invalid or has expired. Request a new code and try again.")
    }
    if (isOtpExpired(challenge.expiresAt)) {
        throw new OtpError("The code has expired. Request a new code and try again.")
    }
    if (challenge.attempts >= MAX_OTP_ATTEMPTS) {
        throw new OtpError("Too many incorrect attempts. Request a new code.", 429)
    }
    if (otpMatches(challenge, code)) {
        let consumeQuery = emailOtpModel.findOneAndDelete({
            _id: challenge._id,
            codeHash: challenge.codeHash,
            attempts: { $lt: MAX_OTP_ATTEMPTS },
            expiresAt: { $gt: new Date() }
        })
        if (includePasswordHash) consumeQuery = consumeQuery.select("+passwordHash")
        const consumedChallenge = await consumeQuery
        if (!consumedChallenge) {
            throw new OtpError("The code is invalid or has expired. Request a new code and try again.")
        }
        return consumedChallenge
    }

    const updatedChallenge = await emailOtpModel.findOneAndUpdate(
        { _id: challenge._id, attempts: { $lt: MAX_OTP_ATTEMPTS } },
        { $inc: { attempts: 1 } },
        { new: true }
    )
    if (!updatedChallenge || updatedChallenge.attempts >= MAX_OTP_ATTEMPTS) {
        throw new OtpError("Too many incorrect attempts. Request a new code.", 429)
    }
    throw new OtpError("The code is incorrect. Please try again.")
}

module.exports = {
    issueOtpChallenge,
    verifyOtpChallenge,
    generateOtpCode,
    getOtpHash,
    isOtpExpired,
    OtpError,
    REGISTRATION_OTP_TTL_MS,
    PASSWORD_RESET_OTP_TTL_MS,
    OTP_RESEND_COOLDOWN_MS,
    MAX_OTP_SENDS_PER_HOUR,
    MAX_OTP_ATTEMPTS
}

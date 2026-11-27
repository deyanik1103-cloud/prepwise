const assert = require("node:assert/strict")
const test = require("node:test")
const emailOtpModel = require("../src/models/emailOtp.model")
const {
    generateOtpCode,
    getOtpHash,
    isOtpExpired,
    REGISTRATION_OTP_TTL_MS,
    PASSWORD_RESET_OTP_TTL_MS
} = require("../src/services/email-otp.service")

test("generates six-digit OTPs and stores only purpose-bound hashes", () => {
    const code = generateOtpCode()
    const hash = getOtpHash("person@example.com", "registration", code, "test-secret")

    assert.match(code, /^\d{6}$/)
    assert.match(hash, /^[a-f0-9]{64}$/)
    assert.notEqual(hash, code)
    assert.notEqual(
        hash,
        getOtpHash("person@example.com", "password-reset", code, "test-secret")
    )
})

test("uses a two-minute registration code and five-minute reset code", () => {
    assert.equal(REGISTRATION_OTP_TTL_MS, 2 * 60 * 1000)
    assert.equal(PASSWORD_RESET_OTP_TTL_MS, 5 * 60 * 1000)
})

test("treats a code as expired at its expiry boundary", () => {
    const now = new Date("2026-01-01T00:00:00.000Z")

    assert.equal(isOtpExpired(new Date(now.getTime() + 1), now), false)
    assert.equal(isOtpExpired(now, now), true)
})

test("stores OTP challenges with a unique email-purpose key and MongoDB TTL cleanup", () => {
    const indexes = emailOtpModel.schema.indexes()
    const uniqueChallengeIndex = indexes.find(([fields]) => fields.email === 1 && fields.purpose === 1)
    const ttlIndex = indexes.find(([fields]) => fields.purgeAt === 1)

    assert.equal(uniqueChallengeIndex?.[1].unique, true)
    assert.equal(ttlIndex?.[1].expireAfterSeconds, 0)
    assert.equal(emailOtpModel.schema.path("passwordHash").options.select, false)
})

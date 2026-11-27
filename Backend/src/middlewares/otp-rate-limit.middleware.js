const { rateLimit } = require("express-rate-limit")

const otpRequestLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many code requests. Please wait before trying again." }
})

const otpVerificationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many verification attempts. Please wait before trying again." }
})

module.exports = { otpRequestLimiter, otpVerificationLimiter }

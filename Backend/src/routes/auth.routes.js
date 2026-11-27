const {Router} = require('express');
const authController = require("../controllers/auth.controller")
const authMiddleware = require("../middlewares/auth.middleware")
const { otpRequestLimiter, otpVerificationLimiter } = require("../middlewares/otp-rate-limit.middleware")

const authRouter = Router();

/**
 * @route POST /api/auth/register
 * @description Send a registration email code; create the user only after verification
 * @access Public
 */
authRouter.post("/register", otpRequestLimiter, authController.registerUserController)
/** @route POST /api/auth/verify-registration Verify email and create the account */
authRouter.post("/verify-registration", otpVerificationLimiter, authController.verifyRegistrationCodeController)
/** @route POST /api/auth/resend-verification Resend the registration code */
authRouter.post("/resend-verification", otpRequestLimiter, authController.resendVerificationCodeController)
/** @route POST /api/auth/forgot-password Send a password reset code without revealing account existence */
authRouter.post("/forgot-password", otpRequestLimiter, authController.forgotPasswordController)
/** @route POST /api/auth/reset-password Verify the reset code and set a new password */
authRouter.post("/reset-password", otpVerificationLimiter, authController.resetPasswordController)

/**
 * @route POST /api/auth/login
 * @description login user with email and password
 * @access public
 */

authRouter.post("/login", authController.loginUserController)


/**
 * @route GET /api/auth/logout
 * @description clear token from user cookie and add the token in blacklist
 * @access public
 */
authRouter.get("/logout",authController.logoutUserController)

/**
 * @route GET /api/auth/get-me
 * @description get the current logged in user details
 * @access private
 */

authRouter.get("/get-me",authMiddleware.authUser, authController.getMeController )

module.exports = authRouter;
const userModel = require("../models/user.model");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const tokenBlacklistModel = require("../models/blacklist.model");
const emailOtpModel = require("../models/emailOtp.model");
const { EmailDeliveryError } = require("../services/email.service");
const { issueOtpChallenge, verifyOtpChallenge, OtpError } = require("../services/email-otp.service");

const authCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 24 * 60 * 60 * 1000,
};

function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPassword(password) {
  return typeof password === "string" &&
    password.length >= 8 &&
    Buffer.byteLength(password, "utf8") <= 72;
}

function sendAuthToken(res, user, statusCode = 200, message = "User logged in successfully.") {
  const token = jwt.sign(
    { id: user._id, username: user.username, tokenVersion: user.tokenVersion || 0 },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
  res.cookie("token", token, authCookieOptions);
  return res.status(statusCode).json({
    message,
    user: {
      id: user._id,
      username: user.username,
      email: user.email
    }
  });
}

function respondToOtpError(res, error) {
  if (error instanceof OtpError) {
    return res.status(error.statusCode).json({ message: error.message });
  }
  if (error instanceof EmailDeliveryError) {
    console.error(`Email delivery failed (${error.code}).`);
    const message = error.code === "EMAIL_NOT_CONFIGURED"
      ? "Email delivery is not configured. Add the SMTP settings to the backend environment."
      : "We couldn't send the email. Please try again later.";
    return res.status(503).json({ message });
  }
  throw error;
}

/**
 * @name registerUserController
 * @description Send an email verification code for a pending registration
 * @access Public
 */
async function registerUserController(req, res) {
  const body = req.body || {};
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const email = normalizeEmail(body.email);
  const password = body.password;

  if (!username || !isValidEmail(email) || !isValidPassword(password)) {
    return res.status(400).json({
      message: "Provide a name, valid email, and password between 8 and 72 bytes.",
    });
  }
  if (username.length > 50) {
    return res.status(400).json({ message: "Your name must be 50 characters or fewer." });
  }

  const isUserAlreadyExists = await userModel.findOne({
    $or: [{ username }, { email }],
  });

  if (isUserAlreadyExists) {
    return res.status(400).json({
      message: "An account already exists with this email address or username.",
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    await issueOtpChallenge({ email, purpose: "registration", username, passwordHash });
    return res.status(202).json({
      message: "A 6-digit verification code was sent to your email. It expires in 2 minutes."
    });
  } catch (error) {
    return respondToOtpError(res, error);
  }
}

async function resendVerificationCodeController(req, res) {
  const email = normalizeEmail((req.body || {}).email);
  if (!isValidEmail(email)) {
    return res.status(400).json({ message: "Please provide a valid email address." });
  }

  const pendingRegistration = await emailOtpModel.findOne({ email, purpose: "registration" });
  if (!pendingRegistration) {
    return res.status(404).json({ message: "No pending registration was found. Please submit the registration form again." });
  }

  try {
    await issueOtpChallenge({ email, purpose: "registration" });
    return res.status(202).json({
      message: "A new 6-digit verification code was sent. It expires in 2 minutes."
    });
  } catch (error) {
    return respondToOtpError(res, error);
  }
}

async function verifyRegistrationCodeController(req, res) {
  const body = req.body || {};
  const email = normalizeEmail(body.email);
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!isValidEmail(email) || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ message: "Provide a valid email address and 6-digit code." });
  }

  try {
    const challenge = await verifyOtpChallenge({
      email,
      purpose: "registration",
      code,
      includePasswordHash: true
    });
    if (!challenge.username || !challenge.passwordHash) {
      await emailOtpModel.deleteOne({ _id: challenge._id });
      return res.status(400).json({ message: "Registration expired. Please submit the registration form again." });
    }

    const existingUser = await userModel.findOne({ $or: [{ username: challenge.username }, { email }] });
    if (existingUser) {
      await emailOtpModel.deleteOne({ _id: challenge._id });
      return res.status(409).json({ message: "An account already exists with this email address or username." });
    }

    const user = await userModel.create({
      username: challenge.username,
      email,
      password: challenge.passwordHash,
      emailVerified: true
    });
    await emailOtpModel.deleteOne({ _id: challenge._id });
    return sendAuthToken(res, user, 201, "Email verified and account created successfully.");
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An account already exists with this email address or username." });
    }
    return respondToOtpError(res, error);
  }
}

/**
 * @name loginUserController
 * @description login a user, expects email and password in the request body
 * @access public
 */
async function loginUserController(req, res) {
  const body = req.body || {};
  const email = normalizeEmail(body.email);
  const password = body.password;
  if (!isValidEmail(email) || typeof password !== "string") {
    return res.status(400).json({ message: "Please provide a valid email and password." });
  }

  const user = await userModel.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(400).json({ message: "Invalid email or password." });
  }
  if (user.emailVerified === false) {
    return res.status(403).json({
      code: "EMAIL_NOT_VERIFIED",
      message: "Please verify your email before logging in."
    });
  }

  return sendAuthToken(res, user);
}

async function forgotPasswordController(req, res) {
  const email = normalizeEmail((req.body || {}).email);
  if (!isValidEmail(email)) {
    return res.status(400).json({ message: "Please provide a valid email address." });
  }

  const genericResponse = {
    message: "If an account exists for that email, a password reset code has been sent."
  };
  // Case-insensitive match so accounts saved with capital letters are still found
  const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const user = await userModel.findOne({ email: new RegExp(`^${escaped}$`, "i") });
  if (!user) {
    console.warn(`[forgot-password] No account found for ${email}. No email sent.`);
    return res.status(202).json(genericResponse);
  }
  if (user.emailVerified === false) {
    console.warn(`[forgot-password] Account ${email} is not verified. No email sent.`);
    return res.status(202).json(genericResponse);
  }

  try {
    await issueOtpChallenge({ email: user.email.trim().toLowerCase(), purpose: "password-reset" });
    console.log(`[forgot-password] Reset code sent to ${email}.`);
    return res.status(202).json(genericResponse);
  } catch (error) {
    if (error instanceof OtpError && error.statusCode === 429) {
      console.warn(`[forgot-password] Throttled for ${email}: ${error.message}`);
      return res.status(202).json(genericResponse);
    }
    return respondToOtpError(res, error);
  }
}

async function resetPasswordController(req, res) {
  const body = req.body || {};
  const email = normalizeEmail(body.email);
  const code = typeof body.code === "string" ? body.code.trim() : "";
  const password = body.password;
  if (!isValidEmail(email) || !/^\d{6}$/.test(code) || !isValidPassword(password)) {
    return res.status(400).json({
      message: "Provide a valid email, 6-digit code, and password between 8 and 72 bytes."
    });
  }

  try {
    const challenge = await verifyOtpChallenge({ email, purpose: "password-reset", code });
    const user = await userModel.findOne({ email });
    if (!user || user.emailVerified === false) {
      await emailOtpModel.deleteOne({ _id: challenge._id });
      return res.status(400).json({ message: "The code is invalid or has expired. Request a new code and try again." });
    }

    user.password = await bcrypt.hash(password, 10);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    await emailOtpModel.deleteOne({ _id: challenge._id });
    return res.status(200).json({ message: "Password reset successfully. You can now sign in." });
  } catch (error) {
    return respondToOtpError(res, error);
  }
}

/**
 * @name logoutUserController
 * @description clear token from user cookie and add the token in blacklist
 * @access public
 */
async function logoutUserController(req, res) {
    const token = req.cookies.token

    if(token) {
        await tokenBlacklistModel.create({token})
    }

    const { maxAge, ...clearCookieOptions } = authCookieOptions
    res.clearCookie("token", clearCookieOptions)

    res.status(200).json({
        message: "User logged out successfully"
    })
}

/**
 * @name getMeController
 * @description get the current logged in user details
 * @access private
 */
async function getMeController(req, res){
    const user = await userModel.findById(req.user.id)

    res.status(200).json({
        message: "User details fetched successfully.",
        user:{
            id: user._id,
            username: user.username,
            email: user.email
        }
    })
}

module.exports = {
  registerUserController,
  resendVerificationCodeController,
  verifyRegistrationCodeController,
  loginUserController,
  forgotPasswordController,
  resetPasswordController,
  logoutUserController,
  getMeController
};

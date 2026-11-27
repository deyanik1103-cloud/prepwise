const express = require ("express")
const authMiddleware = require("../middlewares/auth.middleware")
const interviewController = require("../controllers/interview.controller")
const interviewRouter = express.Router()
const upload = require("../middlewares/file.middleware")

/**
 * @route POST /api/interview
 * @description generate new interview report on the basis of user self description, resume pdf, and job description
 * @access private
 */
interviewRouter.post("/", authMiddleware.authUser,upload.single("resume"), interviewController.generateInterviewReportController)

/**
 * @route POST /api/interview/targeted-resume
 * @description Generate a job-targeted resume PDF from the user's resume and job description
 * @access private
 */
interviewRouter.post(
    "/targeted-resume",
    authMiddleware.authUser,
    upload.single("resume"),
    interviewController.generateTargetedResumeController
)


module.exports = interviewRouter
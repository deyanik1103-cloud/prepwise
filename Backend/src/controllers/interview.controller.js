const { PDFParse } = require("pdf-parse")
const generateInterviewReport = require("../services/ai.service")
const createResumePdf = require("../services/resume-pdf.service")
const interviewReportModel = require("../models/interviewReport.model")

async function extractResumeText(fileBuffer) {
    const parser = new PDFParse({ data: fileBuffer })
    try {
        const result = await parser.getText()
        return result.text
    } finally {
        await parser.destroy()
    }
}

async function generateInterviewReportController(req, res) {
    const {selfDescription, jobDescription } = req.body
    if (!req.file) {
        return res.status(400).json({ message: "Please upload a PDF resume." })
    }
    if (!jobDescription?.trim()) {
        return res.status(400).json({ message: "Please provide a job description." })
    }
    const resumeContent = await extractResumeText(req.file.buffer)
    const interviewReportData = await generateInterviewReport({
        resume: resumeContent,
        selfDescription,
        jobDescription
    })

    const interviewReport = await interviewReportModel.create({
        user: req.user.id,
        resume: resumeContent,
        selfDescription,
        jobDescription,
        ...interviewReportData
    })

    res.status(201).json({
        message:"Interview report generated successfully!",
        interviewReport
    })
}

async function generateTargetedResumeController(req, res) {
    if (!req.file) {
        return res.status(400).json({ message: "Please upload a PDF resume." })
    }

    const jobDescription = typeof req.body.jobDescription === "string" ? req.body.jobDescription.trim() : ""
    const selfDescription = typeof req.body.selfDescription === "string" ? req.body.selfDescription.trim() : ""
    if (!jobDescription) {
        return res.status(400).json({ message: "Please provide a job description." })
    }
    if (jobDescription.length > 20000) {
        return res.status(400).json({ message: "Please keep the job description under 20,000 characters." })
    }
    if (selfDescription.length > 5000) {
        return res.status(400).json({ message: "Please keep your description under 5,000 characters." })
    }

    const resumeContent = (await extractResumeText(req.file.buffer)).trim()
    if (!resumeContent) {
        return res.status(400).json({ message: "We couldn't read any text from that PDF. Please upload a text-based PDF." })
    }
    if (resumeContent.length > 40000) {
        return res.status(400).json({ message: "Please upload a resume with less than 40,000 characters of text." })
    }

    const targetedResume = await generateInterviewReport.generateTargetedResume({
        resume: resumeContent,
        selfDescription,
        jobDescription
    })

    const hasResumeContent = Boolean(
        targetedResume.summary ||
        targetedResume.skills.length ||
        targetedResume.experience.length ||
        targetedResume.projects.length ||
        targetedResume.education.length ||
        targetedResume.certifications.length
    )
    if (!hasResumeContent) {
        return res.status(502).json({ message: "We couldn't create a resume from the supplied information. Please check the PDF and try again." })
    }

    const pdf = await createResumePdf(targetedResume)
    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="targeted-resume.pdf"',
        "Content-Length": pdf.length,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    })
    return res.send(pdf)
}

module.exports = { generateInterviewReportController, generateTargetedResumeController }
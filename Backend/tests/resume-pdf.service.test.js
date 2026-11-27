const assert = require("node:assert/strict")
const test = require("node:test")
const { PDFParse } = require("pdf-parse")
const createResumePdf = require("../src/services/resume-pdf.service")

test("creates a readable PDF with the supplied resume sections", async () => {
    const pdf = await createResumePdf({
        fullName: "Alex Morgan",
        headline: "Full-Stack Developer",
        email: "alex@example.com",
        phone: "",
        location: "Seattle, WA",
        linkedin: "",
        website: "",
        summary: "Developer experienced in building web applications.",
        skills: ["JavaScript", "React", "Node.js"],
        experience: [{
            title: "Software Developer",
            company: "Example Company",
            location: "Seattle, WA",
            dates: "2021–2024",
            bullets: ["Built and maintained customer-facing applications."]
        }],
        projects: [{
            name: "Interview Prep Tool",
            technologies: ["React", "Node.js"],
            bullets: ["Created a role-focused interview practice experience."]
        }],
        education: [{
            degree: "B.S. Computer Science",
            institution: "Example University",
            location: "",
            dates: "2021",
            details: []
        }],
        certifications: ["Cloud Fundamentals"]
    })

    assert.equal(pdf.subarray(0, 5).toString(), "%PDF-")

    const parser = new PDFParse({ data: pdf })
    try {
        const result = await parser.getText()
        assert.match(result.text, /Alex Morgan/)
        assert.match(result.text, /PROFESSIONAL SUMMARY/)
        assert.match(result.text, /PROFESSIONAL EXPERIENCE/)
        assert.match(result.text, /JavaScript/)
        assert.match(result.text, /Example Company/)
        assert.match(result.text, /- Built and maintained/)
        assert.match(result.text, /Interview Prep Tool/)
        assert.match(result.text, /Example University/)
        assert.match(result.text, /Cloud Fundamentals/)
    } finally {
        await parser.destroy()
    }
})

test("does not add a placeholder name when the source has none", async () => {
    const pdf = await createResumePdf({
        fullName: "",
        headline: "",
        email: "",
        phone: "",
        location: "",
        linkedin: "",
        website: "",
        summary: "Experienced developer.",
        skills: [],
        experience: [],
        projects: [],
        education: [],
        certifications: []
    })

    const parser = new PDFParse({ data: pdf })
    try {
        const result = await parser.getText()
        assert.match(result.text, /Experienced developer/)
        assert.doesNotMatch(result.text, /Professional Resume/)
    } finally {
        await parser.destroy()
    }
})

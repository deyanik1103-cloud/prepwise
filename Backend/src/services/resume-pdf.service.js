const PDFDocument = require("pdfkit")

const COLORS = {
    accent: "#176ca1",
    body: "#30343a",
    muted: "#626a73",
    rule: "#cfd5dc"
}

function cleanText(value) {
    return typeof value === "string" ? value.trim() : ""
}

function createResumePdf(resume) {
    return new Promise((resolve, reject) => {
        const document = new PDFDocument({
            size: "LETTER",
            margins: { top: 48, bottom: 48, left: 54, right: 54 },
            info: {
                Title: "Targeted Resume",
                Author: "Prepwise"
            }
        })
        const chunks = []
        const contentWidth = document.page.width - document.page.margins.left - document.page.margins.right

        document.on("data", chunk => chunks.push(chunk))
        document.on("end", () => resolve(Buffer.concat(chunks)))
        document.on("error", reject)

        const ensureSpace = (height) => {
            if (document.y + height > document.page.height - document.page.margins.bottom) {
                document.addPage()
            }
        }

        const addSectionHeading = (title) => {
            ensureSpace(30)
            document.moveDown(0.55)
            document.font("Helvetica-Bold").fontSize(11).fillColor(COLORS.accent)
            document.text(title.toUpperCase(), { width: contentWidth })
            const ruleY = document.y + 3
            document.moveTo(document.page.margins.left, ruleY)
                .lineTo(document.page.width - document.page.margins.right, ruleY)
                .strokeColor(COLORS.rule)
                .lineWidth(0.6)
                .stroke()
            document.y = ruleY + 8
        }

        const addParagraph = (value, { font = "Helvetica", size = 9.5, color = COLORS.body, lineGap = 2 } = {}) => {
            const text = cleanText(value)
            if (!text) return

            document.font(font).fontSize(size)
            const height = document.heightOfString(text, { width: contentWidth, lineGap })
            ensureSpace(height + 4)
            document.fillColor(color).text(text, { width: contentWidth, lineGap })
            document.moveDown(0.25)
        }

        const addBullet = (value) => {
            const text = cleanText(value)
            if (!text) return

            document.font("Helvetica").fontSize(9.5)
            const textWidth = contentWidth - 14
            const bulletText = `- ${text}`
            const height = document.heightOfString(bulletText, { width: textWidth, lineGap: 2 })
            ensureSpace(height + 4)
            const startY = document.y
            document.fillColor(COLORS.body).text(bulletText, document.page.margins.left + 13, startY, {
                width: textWidth,
                lineGap: 2
            })
            document.moveDown(0.2)
        }

        const addExperience = (item) => {
            const title = cleanText(item.title)
            const company = cleanText(item.company)
            const details = [company, cleanText(item.location), cleanText(item.dates)].filter(Boolean).join(" | ")
            if (!title && !details && !item.bullets?.length) return

            ensureSpace(34)
            if (title) {
                document.font("Helvetica-Bold").fontSize(10).fillColor(COLORS.body)
                document.text(title, { width: contentWidth })
            }
            if (details) {
                addParagraph(details, { size: 8.5, color: COLORS.muted, lineGap: 1 })
            }
            item.bullets?.forEach(addBullet)
            document.moveDown(0.3)
        }

        try {
            const name = cleanText(resume.fullName)
            if (name) {
                document.font("Helvetica-Bold").fontSize(23).fillColor(COLORS.body)
                document.text(name, { width: contentWidth })
            }

            if (cleanText(resume.headline)) {
                document.moveDown(0.2)
                document.font("Helvetica-Bold").fontSize(11).fillColor(COLORS.accent)
                document.text(cleanText(resume.headline), { width: contentWidth })
            }

            const contact = [
                resume.email,
                resume.phone,
                resume.location,
                resume.linkedin,
                resume.website
            ].map(cleanText).filter(Boolean).join("  |  ")
            if (contact) {
                document.moveDown(0.45)
                document.font("Helvetica").fontSize(8.5).fillColor(COLORS.muted)
                document.text(contact, { width: contentWidth, lineGap: 2 })
            }

            document.moveDown(0.6)
            document.moveTo(document.page.margins.left, document.y)
                .lineTo(document.page.width - document.page.margins.right, document.y)
                .strokeColor(COLORS.rule)
                .lineWidth(0.8)
                .stroke()
            document.moveDown(0.35)

            if (cleanText(resume.summary)) {
                addSectionHeading("Professional Summary")
                addParagraph(resume.summary)
            }

            if (resume.skills?.length) {
                addSectionHeading("Skills")
                addParagraph(resume.skills.map(cleanText).filter(Boolean).join("  |  "), { size: 9 })
            }

            if (resume.experience?.length) {
                addSectionHeading("Professional Experience")
                resume.experience.forEach(addExperience)
            }

            if (resume.projects?.length) {
                addSectionHeading("Projects")
                resume.projects.forEach(project => {
                    const name = cleanText(project.name)
                    const technologies = (project.technologies || []).map(cleanText).filter(Boolean).join(", ")
                    if (name) {
                        ensureSpace(24)
                        document.font("Helvetica-Bold").fontSize(10).fillColor(COLORS.body)
                        document.text(name, { width: contentWidth })
                    }
                    if (technologies) {
                        addParagraph(technologies, { size: 8.5, color: COLORS.muted, lineGap: 1 })
                    }
                    project.bullets?.forEach(addBullet)
                    document.moveDown(0.25)
                })
            }

            if (resume.education?.length) {
                addSectionHeading("Education")
                resume.education.forEach(item => {
                    const title = [cleanText(item.degree), cleanText(item.institution)].filter(Boolean).join(" | ")
                    if (title) {
                        ensureSpace(24)
                        document.font("Helvetica-Bold").fontSize(9.5).fillColor(COLORS.body)
                        document.text(title, { width: contentWidth })
                    }
                    const details = [cleanText(item.location), cleanText(item.dates)].filter(Boolean).join(" | ")
                    if (details) addParagraph(details, { size: 8.5, color: COLORS.muted, lineGap: 1 })
                    item.details?.forEach(addBullet)
                    document.moveDown(0.25)
                })
            }

            if (resume.certifications?.length) {
                addSectionHeading("Certifications")
                resume.certifications.forEach(addBullet)
            }

            document.end()
        } catch (error) {
            reject(error)
        }
    })
}

module.exports = createResumePdf

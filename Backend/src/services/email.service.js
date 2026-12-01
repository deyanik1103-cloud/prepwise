const nodemailer = require("nodemailer")

class EmailDeliveryError extends Error {
    constructor(message, code) {
        super(message)
        this.name = "EmailDeliveryError"
        this.code = code
    }
}

let transporter

function getTransporter() {
    const host = process.env.SMTP_HOST
    const port = Number(process.env.SMTP_PORT)
    const user = process.env.SMTP_USER
    const password = process.env.SMTP_PASSWORD
    const from = process.env.EMAIL_FROM

    if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !password || !from) {
        throw new EmailDeliveryError("Email delivery is not configured.", "EMAIL_NOT_CONFIGURED")
    }

    if (!transporter) {
        transporter = nodemailer.createTransport({
            host,
            port,
            secure: process.env.SMTP_SECURE === "true",
            auth: { user, pass: password },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 15000
        })
    }

    return { transporter, from }
}

async function sendViaBrevoApi({ email, subject, text, html }) {
    const apiKey = process.env.BREVO_API_KEY
    const senderEmail = process.env.BREVO_SENDER_EMAIL
    const senderName = process.env.BREVO_SENDER_NAME || "Prepwise"
    if (!senderEmail) {
        throw new EmailDeliveryError("Email delivery is not configured.", "EMAIL_NOT_CONFIGURED")
    }

    let response
    try {
        response = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
                "accept": "application/json",
                "content-type": "application/json",
                "api-key": apiKey
            },
            body: JSON.stringify({
                sender: { name: senderName, email: senderEmail },
                to: [{ email }],
                subject,
                textContent: text,
                htmlContent: html
            }),
            signal: AbortSignal.timeout(8000)
        })
    } catch (error) {
        console.error("Brevo request failed.", { name: error.name, code: error.code })
        throw new EmailDeliveryError("The verification email could not be sent.", "EMAIL_SEND_FAILED")
    }

    if (!response.ok) {
        const detail = await response.text().catch(() => "")
        console.error("Brevo rejected the email.", { status: response.status, detail: detail.slice(0, 300) })
        throw new EmailDeliveryError("The verification email could not be sent.", "EMAIL_SEND_FAILED")
    }
}

async function sendOtpEmail({ email, code, purpose, expiresInMinutes }) {
    const isRegistration = purpose === "registration"
    const purposeText = isRegistration ? "verify your email" : "reset your password"
    const subject = isRegistration ? "Your Prepwise verification code" : "Your Prepwise password reset code"
    const text = `Use this code to ${purposeText}: ${code}\n\nIt expires in ${expiresInMinutes} minutes. If you did not request this, you can ignore this email.`
    const html = `<div style="font-family:Arial,sans-serif;color:#25282d;line-height:1.6"><h2>${subject}</h2><p>Use this code to ${purposeText}:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>This code expires in ${expiresInMinutes} minutes. If you did not request it, you can ignore this email.</p></div>`

    // HTTPS API (works on Render's free tier, which blocks SMTP ports)
    if (process.env.BREVO_API_KEY) {
        return sendViaBrevoApi({ email, subject, text, html })
    }

    // SMTP fallback (works locally, or on hosts that allow SMTP)
    const { transporter: mailTransporter, from } = getTransporter()
    try {
        await mailTransporter.sendMail({ from, to: email, subject, text, html })
    } catch (error) {
        console.error("SMTP delivery failed.", {
            code: error.code,
            responseCode: error.responseCode,
            command: error.command
        })
        throw new EmailDeliveryError("The verification email could not be sent.", "EMAIL_SEND_FAILED")
    }
}

module.exports = { sendOtpEmail, EmailDeliveryError }

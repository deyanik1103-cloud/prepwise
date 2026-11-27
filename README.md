# Prepwise

Prepwise turns a resume and a job description into a personalized interview preparation report, with role alignment, practice questions, skill gaps, and a day-by-day plan. It can also create a job-targeted, single-column, text-based PDF resume designed for ATS readability. Email verification and password recovery use time-limited email codes.

## Stack

- Frontend: React, Vite, React Router, Sass
- Backend: Node.js, Express, MongoDB/Mongoose
- AI: Google GenAI
- Resume parsing: `pdf-parse`
- Resume PDF generation: `pdfkit`
- Email delivery: SMTP via Nodemailer

## Run locally

Requirements: Node.js, MongoDB, a Google GenAI API key, and SMTP credentials for sending email codes.

1. Configure the backend:

   ```powershell
   cd Backend
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```

   Set `MONGO_URI`, `JWT_SECRET`, and `GOOGLE_GENAI_API_KEY` in `Backend/.env`. For Gmail, use `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, and `SMTP_SECURE=false` (or port `465` with `SMTP_SECURE=true`). Set `SMTP_USER` and `EMAIL_FROM` to your Gmail address, and use a Google App Password for `SMTP_PASSWORD` (requires 2-Step Verification; do not use your normal Google password). The example uses placeholders; never commit real credentials.

   Registration codes expire after 2 minutes; password reset codes expire after 5 minutes. Codes are single-use, resend is throttled, and verification attempts are limited.

2. Configure and run the frontend in another terminal:

   ```powershell
   cd Frontend
   Copy-Item .env.example .env.local
   npm install
   npm run dev
   ```

   `VITE_API_BASE_URL` should be the backend origin, without an `/api` suffix.

## Production deployment

- Deploy the backend as a Node.js service and provide `PORT`, `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `GOOGLE_GENAI_API_KEY`, `FRONTEND_URL`, and the SMTP settings in the hosting provider's secret/environment settings.
- Deploy `Frontend` as a static Vite site. Set `VITE_API_BASE_URL` to the public backend origin and build with `npm run build`.
- Configure the static host to serve `index.html` for unknown paths so client-side routes such as `/home` work when refreshed.
- Use HTTPS for both deployed origins. The backend sets the auth cookie as `Secure` and `SameSite=None` in production and allows the configured `FRONTEND_URL`.
- Never commit `.env` files or real API keys. The checked-in `.env.example` files contain placeholders only.

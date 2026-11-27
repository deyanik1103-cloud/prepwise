# Prepwise

Prepwise turns a resume and a job description into a personalized interview preparation report, with role alignment, practice questions, skill gaps, and a day-by-day plan. It can also create a job-targeted, single-column, text-based PDF resume designed for ATS readability. Users should review generated details before submitting.

## Stack

- Frontend: React, Vite, React Router, Sass
- Backend: Node.js, Express, MongoDB/Mongoose
- AI: Google GenAI
- Resume parsing: `pdf-parse`
- Resume PDF generation: `pdfkit`

## Run locally

Requirements: Node.js, MongoDB, and a Google GenAI API key.

1. Configure the backend:

   ```powershell
   cd Backend
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```

   Set `MONGO_URI`, `JWT_SECRET`, and `GOOGLE_GENAI_API_KEY` in `Backend/.env`.

2. Configure and run the frontend in another terminal:

   ```powershell
   cd Frontend
   Copy-Item .env.example .env.local
   npm install
   npm run dev
   ```

   `VITE_API_BASE_URL` should be the backend origin, without an `/api` suffix.

## Production deployment

- Deploy the backend as a Node.js service and provide `PORT`, `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `GOOGLE_GENAI_API_KEY`, and `FRONTEND_URL` in the hosting provider's secret/environment settings.
- Deploy `Frontend` as a static Vite site. Set `VITE_API_BASE_URL` to the public backend origin and build with `npm run build`.
- Configure the static host to serve `index.html` for unknown paths so client-side routes such as `/home` work when refreshed.
- Use HTTPS for both deployed origins. The backend sets the auth cookie as `Secure` and `SameSite=None` in production and allows the configured `FRONTEND_URL`.
- Never commit `.env` files or real API keys. The checked-in `.env.example` files contain placeholders only.

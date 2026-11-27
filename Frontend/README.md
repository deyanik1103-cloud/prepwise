# Prepwise frontend

The React/Vite client for Prepwise. See the [project README](../README.md) for full-stack setup and deployment instructions.

## Local development

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

Set `VITE_API_BASE_URL` in `.env.local` to the backend origin (for example `http://localhost:3000`). Run `npm run lint` and `npm run build` before deploying.

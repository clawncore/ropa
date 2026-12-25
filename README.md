# Three years, Ropa

Next.js version of the anniversary page, ready for local development and Vercel.

## Local setup

1. Install Node.js 18.17 or newer.
2. Run:

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`.

## Gate

Any non-empty word submitted in the gate opens the page. No environment variables or secrets are required.

## Vercel

Import the repository in Vercel. No environment variable setup is required.

Vercel will use `npm run build` automatically. The expected Next.js output is supported without additional configuration.

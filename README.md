# Three years, Ropa

Next.js version of the anniversary page, ready for local development and Vercel.

## Local setup

1. Install Node.js 18.17 or newer.
2. Copy `.env.example` to `.env.local`.
3. Set `PAGE_WORD` to the private word that opens the page.
4. Run:

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`.

## Environment variables

- `PAGE_WORD`: required server-only gate word.
- Do not prefix it with `NEXT_PUBLIC_`; that would expose it to browsers.
- `.env.local` is ignored by Git.

## Vercel

Import the repository in Vercel, then add `PAGE_WORD` under **Project Settings > Environment Variables**. Redeploy after changing it.

Vercel will use `npm run build` automatically. The expected Next.js output is supported without additional configuration.

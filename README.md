# ShuleKit Kenya

A mobile-first CBC learning-resource marketplace for Kenyan teachers, parents and learners.

## Current starter
- Next.js App Router + TypeScript
- Responsive landing page and resource catalogue
- Search and grade/subject filters (client-side demo data)
- Clear setup instructions and planned integration points

## Run locally
Requires Node.js 20.9+.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Project status
This is the initial frontend starter. Authentication, database, file storage, M-Pesa payments and protected downloads are **not yet connected**. Do not accept real payments or upload paid materials until server-side payment verification and access control are implemented.

## Planned stack
- Next.js App Router and TypeScript
- Supabase Auth, Postgres and Storage
- Safaricom Daraja API (sandbox first)
- Vercel deployment

## Content and rights
Only publish resources you created or have permission to distribute. Prices and sample listings in this starter are illustrative.

## Environment
Copy `.env.example` to `.env.local` when integrations are added. Never commit secrets or API keys.

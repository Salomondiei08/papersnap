# PaperSnap

PaperSnap is a polished web app that turns research paper PDFs into clean, shareable summary pages.

## Features

- Upload a PDF (drag and drop)
- Extract PDF text on the server (`pdf-parse`)
- One OpenAI structured-output call for all summary sections
- Public share page at `/d/[share_slug]`
- Copy buttons for every section + share link button
- Basic per-IP rate limiting
- MySQL database persistence + optional Supabase Storage direct upload

## Tech Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Next.js API routes for backend processing
- `pdf-parse` for PDF text extraction
- OpenAI Responses API (structured JSON schema)
- MySQL (`mysql2`)
- Supabase Storage (optional, recommended on Vercel for larger uploads)

## Environment Variables

See `.env.example`.

Required:

- `DATABASE_URL` (MySQL connection URL)

Optional:

- `OPENAI_API_KEY` (server key; users can also paste a key directly in the UI)
- `OPENAI_MODEL` (default `gpt-4.1-mini`)
- `RATE_LIMIT_PER_MINUTE` (default `5`)

Recommended for Vercel + 25MB PDFs:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET`

## Local Development

1. Install dependencies:

```bash
npm install
```

2. Create `.env.local` from `.env.example` and fill values.

3. Run the SQL schema in `mysql/schema.sql` against your MySQL database.

4. Start dev server:

```bash
npm run dev
```

5. Open `http://localhost:3000`.

## SQL Schema (MySQL / `documents`)

See `mysql/schema.sql`.

## Deployment (Vercel + MySQL + optional Supabase Storage)

### 1. Create a MySQL database

Use Railway MySQL, PlanetScale, Aiven, or any MySQL 8+ provider.

1. Create a MySQL database.
2. Run `mysql/schema.sql`.
3. Copy the MySQL connection string into `DATABASE_URL`.

### 2. Create Supabase Storage bucket (recommended for 25MB uploads on Vercel)

1. Create a bucket (example: `paper-pdfs`).
2. Set bucket name in `NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET`.
3. Choose one read strategy for processing:
   - Easiest MVP: make the bucket public (API downloads via public URL).
   - More secure: keep bucket private and set `SUPABASE_SERVICE_ROLE_KEY` so the API can download server-side.
4. Add a storage policy that allows anonymous upload to the bucket (MVP) or use authenticated/signed upload in a later iteration.

Minimal MVP policy SQL is provided in `supabase/storage-policies.sql`.

### 3. Create OpenAI API key

1. Generate an API key in the OpenAI dashboard.
2. (Optional) Add it as `OPENAI_API_KEY` on the server.
3. Users can also paste their own API key directly in the UI.
4. Optionally set `OPENAI_MODEL`.

### 4. Deploy to Vercel

1. Push this repo to GitHub.
2. In Vercel, click **Add New Project** and import the repo.
3. In Vercel project settings, add environment variables:
   - `DATABASE_URL`
   - `OPENAI_API_KEY` (optional)
   - `OPENAI_MODEL` (optional)
   - `RATE_LIMIT_PER_MINUTE` (optional)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET`
   - `SUPABASE_SERVICE_ROLE_KEY` (optional but recommended if the bucket is private)
4. Deploy.
5. Open the deployed URL and test with a PDF.

## Important Notes

- The app supports direct browser upload to Supabase Storage (recommended on Vercel) and falls back to multipart upload to the Next.js API route for local dev.
- Users can paste an OpenAI API key directly in the UI. The backend uses it for that request and does not persist it to MySQL.
- Local PDF persistence is stored in `.local-uploads/` during development only.
- The in-memory rate limiter is basic and resets on server restarts (good enough for MVP).

## Scripts

- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run test`

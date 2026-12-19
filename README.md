# licethub

College ecosystem: subject-wise materials, announcements and chat. Next.js + Supabase.

## Setup

1. Create a Supabase project (or reuse one).
2. Open the Supabase SQL Editor and run `supabase/schema.sql` once.
3. In Supabase -> Authentication -> Providers -> Google: enable Google and paste your Google OAuth client ID and secret. In Google Cloud Console add the callback URL shown by Supabase
   (`https://<project-ref>.supabase.co/auth/v1/callback`) and add your site URL (for local dev: `http://localhost:3000`) to Supabase -> Authentication -> URL Configuration -> Redirect URLs as `http://localhost:3000/auth/callback`.
4. Copy `.env.example` to `.env.local` and fill the values from Supabase Project Settings -> API.
5. `npm install` then `npm run dev`.

## First admin

Sign in with `akflamen@gmail.com`. A database trigger makes that account an admin and verified
automatically. You still pick branch and batch on the first screen.

## Notes

- Files go to Supabase Storage bucket `materials` (private, 20 MB max, PDF only). Downloads use
  short-lived signed links from `/api/materials/:id/download`.
- Uploads are auto-approved when the rule check passes (real PDF, size, title, duplicate hash).
  If `NVIDIA_API_KEY` is set (free key from https://build.nvidia.com/settings), the text of the
  PDF goes to the NVIDIA NIM model `nvidia/nemotron-3.5-lightning-30b-a3b`. Scanned PDFs with no
  readable text, and anything that looks off, go to the admin panel with the reason.
- Username change is limited to once in 30 days by a database trigger.
- Free tier: 1 GB storage, 5 GB egress. The admin Storage tab shows usage.

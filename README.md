# TS Sports Agency website (Next.js)

Public website and admin panel for TS Sports Agency, Malawi. Built for Vercel.

- **Public site:** `/` (Home), `/about`, `/services`, `/players`, `/matches`, `/gallery`, `/contact`
- **Admin panel:** `/admin` (sign in at `/admin/login`)
- **Data:** Neon Postgres. **Photos:** Vercel Blob (falls back to storing small photos in the database if Blob is not connected).

First sign-in on Vercel: username `admin` and the password you set in the `ADMIN_PASSWORD` environment variable (at least 12 characters). Without it the admin account stays locked. On a local computer the password is in `lib/seed.js`.

## Deploy on Vercel

1. Push this project to a **private** GitHub repository.
2. In Vercel: **Add New → Project**, import the repository, leave the framework as Next.js, and click **Deploy** (it will fail to load data until step 3, that is fine).
3. Open the project's **Storage** tab:
   - **Create Database → Neon** (Postgres). Vercel adds `DATABASE_URL` for you.
   - **Create Database → Blob**. Vercel adds `BLOB_READ_WRITE_TOKEN` for you.
4. Open **Settings → Environment Variables** and add `AUTH_SECRET` (at least 40 random characters) and `ADMIN_PASSWORD` (your first admin password, at least 12 characters).
5. Go to **Deployments → ⋯ → Redeploy**.

The first visit creates the tables and loads the starter content (clients, team, services, gallery) automatically.

## Run locally

```
npm install
set DATABASE_URL=postgres://user:pass@localhost:5432/tsagency   (any Postgres)
set AUTH_SECRET=any-long-random-text
npm run dev
```

## Notes

- Uploads are limited to 4 MB per request (a Vercel limit). Photos are resized and re-encoded on upload.
- Enquiries are saved in the admin panel under **Enquiries**. Email sending is not included.

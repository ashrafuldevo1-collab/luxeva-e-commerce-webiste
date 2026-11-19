# LUXEVA — Deployment Guide (Vercel + PostgreSQL) · ডিপ্লয়মেন্ট গাইড

## English

### 1. Prepare a PostgreSQL database

LUXEVA is written database-agnostic (Prisma). For production use PostgreSQL:

- **Vercel Postgres** — Storage tab → Create Database → Postgres (easiest, zero config).
- Or **Neon / Supabase / Railway** — copy the connection string.

### 2. Point Prisma at Postgres

In `prisma/schema.prisma`:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

Then:

```bash
bun run db:push          # creates tables in Postgres
bun prisma/seed.ts       # optional: seed demo content
```

> The schema uses no SQLite-only constructs — the switch is exactly two lines.
> Note: `prisma/seed.ts` writes uploads/product image URLs from `data/image-pool.json`; for production, re-upload imagery via the Admin dashboard (stored per environment).

### 3. Deploy to Vercel

```bash
npm i -g vercel
vercel
```

Or connect the Git repository in the Vercel dashboard. Configure:

| Setting | Value |
|---|---|
| Framework preset | Next.js (auto-detected) |
| Build command | `bun run build` (or default `next build`) |
| Environment variables | see below |

**Environment variables (Vercel → Settings → Environment Variables):**

```
DATABASE_URL = postgresql://…        # your production DB
ADMIN_EMAIL / ADMIN_PASSWORD  # seed-only, keep secret
NEXT_PUBLIC_SITE_URL = https://your-domain.com
SSLCOMMERZ_* / BKASH_*          # only when enabling live payments (see PAYMENTS.md)
CLOUDINARY_*                    # optional hosted images
```

### 4. Image uploads on serverless — important

Vercel's filesystem is ephemeral: admin-uploaded images written to `uploads/` will not persist across deployments. Two supported options:

1. **Cloudinary (recommended)** — set `CLOUDINARY_*` env vars and store uploads via the Cloudinary API in `src/app/api/admin/upload/route.ts` (a clearly marked TODO in the file shows where to add the 5-line upload call). Images keep their current URLs in the database, so no other code changes.
2. **External object storage** — S3/R2/UploadThing; return the public URL from the upload endpoint.

For a small portfolio deployment on a single VPS (Railway, Fly.io, Hetzner), the built-in disk storage works unchanged.

### 5. First-run checklist

- [ ] `db:push` succeeded against production DB
- [ ] Admin login works and **password changed** from the seeded default
- [ ] Admin → Website CMS: update hero slides, banners, contact info, social links
- [ ] Admin → Products: replace demo prices/stock with your own, or keep the demo catalogue
- [ ] Payment settings (Admin → CMS → Payment): set your bKash merchant number
- [ ] Set `NEXT_PUBLIC_SITE_URL` and configure a custom domain + SSL

---

## বাংলা

### ১. PostgreSQL ডেটাবেজ তৈরি

- **Vercel Postgres** — Storage ট্যাব → Create Database → Postgres (সবচেয়ে সহজ)
- অথবা **Neon / Supabase / Railway** — কানেকশন স্ট্রিং কপি করুন

### ২. Prisma পয়েন্ট করুন

`prisma/schema.prisma`-তে:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

তারপর `bun run db:push` চালিয়ে টেবিল তৈরি করুন; চাইলে `bun prisma/seed.ts` দিয়ে ডেমো ডেটা দিন। স্কিমায় SQLite-নির্দিষ্ট কিছু নেই — বদল মাত্র দুই লাইনের।

### ৩. ভার্সেলে ডিপ্লয়

```bash
npm i -g vercel
vercel
```

অথবা ভার্সেল ড্যাশবোর্ডে Git রিপোজিটরি কানেক্ট করুন। Environment Variables এ `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL` এবং প্রয়োজনে `SSLCOMMERZ_*` / `BKASH_*` / `CLOUDINARY_*` দিন।

### ৪. সার্ভারলেসে ইমেজ আপলোড — গুরুত্বপূর্ণ

ভার্সেলের ফাইলসিস্টেম সাময়িক — `uploads/` এ থাকা ছবি ডিপ্লয়মেন্ট বদলালে মুছে যায়। সমাধান:

১. **Cloudinary (সুপারিশকৃত)** — `CLOUDINARY_*` সেট করে `src/app/api/admin/upload/route.ts` এ Cloudinary API যোগ করুন (ফাইলে স্পষ্ট TODO চিহ্নিত)। ডেটাবেজে ইউআরএল অপরিবর্তিত থাকে।
২. **অবজেক্ট স্টোরেজ** — S3 / Cloudflare R2 / UploadThing; আপলোড এন্ডপয়েন্ট থেকে পাবলিক ইউআরএল রিটার্ন করুন।

VPS/Railway/Fly.io-এর মতো একক সার্ভারে বিল্ট-ইন ডিস্ক স্টোরেজ অপরিবর্তিতভাবেই কাজ করে।

### ৫. প্রথম চালানোর চেকলিস্ট

- [ ] প্রোডাকশন ডিবিতে `db:push` সফল
- [ ] অ্যাডমিন লগইন কাজ করছে এবং **সিড করা ডিফল্ট পাসওয়ার্ড বদলানো হয়েছে**
- [ ] সিএমএসে হিরো স্লাইড, ব্যানার, যোগাযোগ তথ্য, সোশ্যাল লিংক হালনাগাদ
- [ ] পেমেন্ট সেটিংসে নিজের বিকাশ মার্চেন্ট নম্বর
- [ ] কাস্টম ডোমেইন + SSL কনফিগার

# LUXEVA — Local Setup Guide · লোকাল সেটআপ গাইড

## English

### Requirements

| Tool | Version | Notes |
|---|---|---|
| Bun | ≥ 1.1 | Runtime + package manager (Node ≥ 20 also works) |
| OS | macOS / Linux / Windows (WSL) | — |

### Step-by-step

1. **Install dependencies**
   ```bash
   bun install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   Local defaults work immediately (SQLite database at `db/custom.db`). See `.env.example` for every optional key (payment gateways, Cloudinary).

3. **Create the database schema**
   ```bash
   bun run db:push
   ```
   This generates the Prisma Client and creates all 19 tables.

4. **Seed demo content**
   ```bash
   bun prisma/seed.ts
   ```
   Creates: admin + demo customer, 24 categories (nested), 5 collections, 38 bilingual products with unique photography, 25 approved reviews + 1 pending, 3 coupons, 3 demo orders (COD delivered / bKash awaiting verification / COD pending), newsletter subscribers, contact messages, and the complete CMS settings.

5. **Run the development server**
   ```bash
   bun run dev
   # → http://localhost:3000
   ```

6. **Log in as admin** — open the site, navigate to `#/admin`, sign in with `admin@luxeva.com` / `LUXEVA#Admin2025`. Change these credentials immediately for any real deployment.

### Useful scripts

| Command | Purpose |
|---|---|
| `bun run dev` | Development server (Turbopack) |
| `bun run lint` | ESLint |
| `bunx tsc --noEmit` | Type check |
| `bun run db:push` | Sync schema → database |
| `bun run db:generate` | Regenerate Prisma Client |
| `bun prisma/seed.ts` | Re-seed demo content (wipes existing data) |
| `bun run build` / `bun run start` | Production build & serve |

### Resetting everything

```bash
bun run db:push
bun prisma/seed.ts
```

### Troubleshooting

- **Images not loading** — product images are remote OSS URLs. Upload your own via Admin → Products → Media or Admin → Website CMS.
- **Admin uploads 404** — ensure the `uploads/` folder exists at the project root and is writable; files are served through `/api/media/<file>`.
- **`P1001` database error** — check `DATABASE_URL` in `.env` and that the `db/` folder exists.

---

## বাংলা

### প্রয়োজনীয় সফটওয়্যার

| টুল | সংস্করণ |
|---|---|
| Bun | ≥ 1.1 (Node ≥ 20 ও চলবে) |
| OS | macOS / Linux / Windows (WSL) |

### ধাপে ধাপে

১. **ডিপেন্ডেন্সি ইনস্টল** — `bun install`

২. **এনভায়রনমেন্ট কনফিগ** — `cp .env.example .env` (লোকালের জন্য ডিফল্ট মানই যথেষ্ট; ডেটাবেজ `db/custom.db`)

৩. **ডেটাবেজ স্কিমা তৈরি** — `bun run db:push` (১৯টি টেবিল + Prisma Client তৈরি হবে)

৪. **ডেমো কনটেন্ট সিড** — `bun prisma/seed.ts` — অ্যাডমিন ও ডেমো কাস্টমার, ২৪ ক্যাটাগরি, ৫ কালেকশন, ৩৮ দ্বিভাষিক পণ্য (প্রতিটির আলাদা আলোকচিত্র), ২৫টি অনুমোদিত রিভিউ, ৩টি কুপন, ৩টি ডেমো অর্ডার (সিওডি ডেলিভারড / বিকাশ যাচাইয়ের অপেক্ষায় / সিওডি অপেক্ষমাণ), সম্পূর্ণ সিএমএস সেটিংস

৫. **ডেভ সার্ভার চালু** — `bun run dev` → http://localhost:3000

৬. **অ্যাডমিন লগইন** — সাইটে `#/admin` এ যান; `admin@luxeva.com` / `LUXEVA#Admin2025` দিয়ে প্রবেশ করুন (বাস্তব ডিপ্লয়মেন্টে সাথে সাথে পাসওয়ার্ড বদলান)

### দরকারি কমান্ড

| কমান্ড | কাজ |
|---|---|
| `bun run dev` | ডেভ সার্ভার |
| `bun run lint` | কোড কোয়ালিটি চেক |
| `bun run db:push` | স্কিমা → ডেটাবেজ সিঙ্ক |
| `bun prisma/seed.ts` | ডেমো কনটেন্ট রি-সিড (আগের ডেটা মুছে যাবে) |
| `bun run build` | প্রোডাকশন বিল্ড |

### সমস্যা সমাধান

- **ছবি লোড হচ্ছে না** — পণ্যের ছবিগুলো রিমোট ইউআরএল। অ্যাডমিন → পণ্য → মিডিয়া থেকে নিজের ছবি আপলোড করুন।
- **আপলোড 404** — প্রজেক্ট রুটে `uploads/` ফোল্ডার আছে ও লেখাযোগ্য কিনা দেখুন; ফাইল `/api/media/<file>` দিয়ে সার্ভ হয়।
- **`P1001` ডেটাবেজ এরর** — `.env`-এ `DATABASE_URL` এবং `db/` ফোল্ডার যাচাই করুন।

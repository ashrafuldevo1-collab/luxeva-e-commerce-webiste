# LUXEVA — Elegance Beyond Time

<div align="center">

**Ultra-premium luxury fashion & e-commerce platform**

Womenswear · Menswear · Bags · Shoes · Watches · Accessories

A 7one Studio portfolio production

</div>

---

## English

### Overview

LUXEVA is a complete, production-ready luxury fashion e-commerce platform built for the fictional international fashion house **LUXEVA**. It is a full-stack application — not a mockup: every product, cart action, checkout, payment verification, order state, CMS edit and admin operation works against a real database.

**Highlights**

- Editorial, image-heavy storefront (184 curated campaign & product photographs)
- Full **English + বাংলা** bilingual system (UI, products, CMS, policies — stored in the database)
- **Dark & light themes** (deep black + champagne gold / warm ivory)
- Complete commerce: cart, coupons, shipping & VAT calculation, guest checkout, COD, bKash/SSLCommerz **manual transaction verification**, order tracking, returns & refunds
- Full **Admin Dashboard** (`#/admin`): analytics, product CRUD with image upload, order & payment management, customers, coupons, reviews moderation, returns, messages, newsletter, **complete Website CMS**, activity audit log
- Security: bcrypt password hashing, HTTP-only session cookies, same-origin CSRF checks, rate limiting, zod input validation, magic-byte file upload validation, role-protected admin APIs, audit logs

### Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript 5 |
| Styling | Tailwind CSS 4 + shadcn/ui (New York) |
| Motion | Framer Motion |
| State | Zustand (+ localStorage persistence) |
| Database | Prisma ORM — SQLite in this sandbox, PostgreSQL-ready |
| Auth | Custom session auth (bcryptjs, HTTP-only cookies) |
| Images | Sourced via image-search, admin-uploaded media served through `/api/media/*` |

### Quick Start (Local)

```bash
# 1. Install dependencies
bun install

# 2. Configure environment
cp .env.example .env          # defaults work out of the box for local dev

# 3. Create the database schema
bun run db:push

# 4. Seed demo content (38 products, 5 collections, 24 categories,
#    reviews, coupons, 3 demo orders, full CMS settings)
bun prisma/seed.ts

# 5. Start the dev server
bun run dev                   # http://localhost:3000
```

### Demo Accounts

| Role | Email | Password |
|---|---|---|
| Admin (SUPER_ADMIN) | `admin@luxeva.com` | `LUXEVA#Admin2025` |
| Customer | `client@luxeva.com` | `Client#2025` |

- Admin console: open the site and navigate to `#/admin`
- Demo coupons: `LUXEVA10` (10% over 20,000৳), `GOLD20` (20% over 100,000৳), `WELCOME1500` (1,500৳ off over 15,000৳)
- Demo orders: one Delivered COD, one bKash **Awaiting Verification** (try verifying it in Admin → Orders), one Pending COD
- Guest checkout requires no account; order tracking needs order number + phone

### Project Structure

```
prisma/schema.prisma        19 models (see "Database Architecture")
prisma/seed.ts              demo content seeder
src/app/api/                49 route handlers (public + /api/admin/*)
src/components/layout/      header, footer, drawers, overlays
src/components/views/       home, shop, product, cart, checkout, account…
src/components/home/        homepage sections (hero, editorial rails…)
src/components/admin/       atelier console (17 modules)
src/components/shared/      product card, images, UI primitives
src/lib/                    types, i18n (EN/BN), stores, auth, validation,
                            rate-limit, api-client, demo content
data/image-pool.json        curated image pool used by the seed
uploads/                    admin image uploads (served via /api/media)
```

### Database Architecture (Prisma models)

AdminUser, Customer, Session, Category (self-nested tree), Collection, Product, ProductImage, ProductVariant (size × colour × stock = inventory), Cart, CartItem, Order, OrderItem, Payment, Coupon, ReturnRequest, ShippingAddress, Review, NewsletterSubscriber, ContactMessage, WebsiteSettings (key–value CMS), ActivityLog — with foreign keys, cascade rules and indexes throughout.

> **SQLite → PostgreSQL:** this sandbox ships SQLite for zero-config local runs. For production switch `provider = "sqlite"` to `"postgresql"` in `prisma/schema.prisma`, point `DATABASE_URL` at Postgres and run `bun run db:push`. All types used are PostgreSQL-compatible.

### Money Flow (never faked)

1. **COD** — order created as `PENDING`; admin marks Delivered → payment auto-`PAID`.
2. **bKash / SSLCommerz / Bank (manual verification)** — customer sends payment to the configured merchant number, enters Transaction ID (+ sender number) at checkout. Order and Payment stay `AWAITING_VERIFICATION` — **never auto-marked paid**. Admin verifies (or rejects) in Orders → order auto-advances to `CONFIRMED`, payment becomes `VERIFIED`.
3. **Cancelling** restores stock; a previously paid online order becomes `REFUNDED` on cancel, and completing an approved return also cascades a refund + stock restore.

### Security Notes

- Passwords: bcrypt (cost 12); never logged, never returned.
- Sessions: random 32-byte tokens, SHA-256 hashed in DB, HTTP-only + SameSite=Lax cookies, 14-day expiry.
- All admin APIs guarded by `requireAdmin()`; every admin mutation is written to `ActivityLog`.
- Mutating endpoints check same-origin; auth/checkout/newsletter/contact endpoints are rate-limited.
- All inputs validated with zod; uploads validated by magic bytes (JPEG/PNG/WebP/GIF/AVIF, ≤ 6 MB) and served from a path-traversal-safe media route.
- Prisma parameterises all queries (no SQL injection surface); no secrets in client code.

### Guides

- [Local Setup Guide](docs/SETUP.md)
- [Vercel Deployment Guide](docs/DEPLOYMENT.md) (incl. PostgreSQL + image storage)
- [Payment Gateway Setup — SSLCommerz & bKash](docs/PAYMENTS.md)
- [Database Backup & Recovery](docs/BACKUP.md)

---

## বাংলা

### সংক্ষিপ্ত পরিচিতি

LUXEVA একটি সম্পূর্ণ, প্রোডাকশন-রেডি বিলাসবহুল ফ্যাশন ই-কমার্স প্ল্যাটফর্ম — কাল্পনিক আন্তর্জাতিক ফ্যাশন ঘরানা **LUXEVA**-এর জন্য নির্মিত। এটি কোনো ডেমো নয়: প্রতিটি পণ্য, কার্ট অ্যাকশন, চেকআউট, পেমেন্ট যাচাই, অর্ডার স্টেট, সিএমএস সম্পাদনা ও অ্যাডমিন অপারেশন বাস্তব ডেটাবেজে কাজ করে।

**বৈশিষ্ট্যসমূহ**

- সম্পাদকীয় ধাঁচের, ছবিসমৃদ্ধ স্টোরফ্রন্ট (১৮৪টি কিউরেটেড ক্যাম্পেইন ও পণ্যের আলোকচিত্র)
- সম্পূর্ণ **ইংরেজি + বাংলা** দ্বিভাষিক ব্যবস্থা (ইউআই, পণ্য, সিএমএস, নীতিমালা — ডেটাবেজে সংরক্ষিত)
- **ডার্ক ও লাইট থিম** (গভীর কালো + শ্যাম্পেন গোল্ড / উষ্ণ আইভরি)
- পূর্ণাঙ্গ ই-কমার্স: কার্ট, কুপন, শিপিং ও ভ্যাট গণনা, গেস্ট চেকআউট, ক্যাশ অন ডেলিভারি, বিকাশ/এসএসএলকমার্জ **ম্যানুয়াল ট্রানজেকশন যাচাই**, অর্ডার ট্র্যাকিং, রিটার্ন ও রিফান্ড
- পূর্ণাঙ্গ **অ্যাডমিন ড্যাশবোর্ড** (`#/admin`): অ্যানালিটিক্স, ইমেজ আপলোডসহ পণ্য ব্যবস্থাপনা, অর্ডার ও পেমেন্ট যাচাই, কাস্টমার, কুপন, রিভিউ মডারেশন, রিটার্ন, বার্তা, নিউজলেটার, **সম্পূর্ণ ওয়েবসাইট সিএমএস**, অডিট লগ
- নিরাপত্তা: bcrypt পাসওয়ার্ড হ্যাশিং, HTTP-only সেশন কুকি, same-origin CSRF যাচাই, রেট লিমিটিং, zod ইনপুট ভ্যালিডেশন, ম্যাজিক-বাইট ফাইল যাচাই, রোল-সুরক্ষিত অ্যাডমিন API, অডিট লগ

### দ্রুত শুরু (লোকাল)

```bash
bun install                    # ১. ডিপেন্ডেন্সি ইনস্টল
cp .env.example .env           # ২. এনভায়রনমেন্ট কনফিগ (ডিফল্টই যথেষ্ট)
bun run db:push                # ৩. ডেটাবেজ স্কিমা তৈরি
bun prisma/seed.ts             # ৪. ডেমো কনটেন্ট সিড (৩৮ পণ্য, কালেকশন, রিভিউ,
                               #    কুপন, ৩টি ডেমো অর্ডার, পূর্ণ সিএমএস)
bun run dev                    # ৫. http://localhost:3000
```

### ডেমো অ্যাকাউন্ট

| ভূমিকা | ইমেইল | পাসওয়ার্ড |
|---|---|---|
| অ্যাডমিন (SUPER_ADMIN) | `admin@luxeva.com` | `LUXEVA#Admin2025` |
| কাস্টমার | `client@luxeva.com` | `Client#2025` |

- অ্যাডমিন কনসোল: সাইটে গিয়ে `#/admin` লিখুন
- ডেমো কুপন: `LUXEVA10` (২০,০০০৳ এর ঊর্ধ্বে ১০%), `GOLD20` (১,০০,০০০৳ এর ঊর্ধ্বে ২০%), `WELCOME1500` (১৫,০০০৳ এর ঊর্ধ্বে ১,৫০০৳ ছাড়)
- ডেমো অর্ডার: একটি ডেলিভারড সিওডি, একটি বিকাশ **যাচাইয়ের অপেক্ষায়** (অ্যাডমিন → অর্ডার থেকে যাচাই করে দেখুন), একটি অপেক্ষমাণ সিওডি
- অ্যাকাউন্ট ছাড়াই চেকআউট করা যায়; অর্ডার ট্র্যাক করতে অর্ডার নম্বর + ফোন লাগবে

### ডেটাবেজ

১৯টি মডেল — AdminUser, Customer, Session, Category (নেস্টেড ট্রি), Collection, Product, ProductImage, ProductVariant (সাইজ × রঙ × স্টক = ইনভেন্টরি), Cart, CartItem, Order, OrderItem, Payment, Coupon, ReturnRequest, ShippingAddress, Review, NewsletterSubscriber, ContactMessage, WebsiteSettings (কি-ভ্যালু সিএমএস), ActivityLog — সম্পূর্ণ ফরেন কি, ক্যাসকেড রুল ও ইনডেক্সসহ।

> **SQLite → PostgreSQL:** এই স্যান্ডবক্সে লোকাল ব্যবহারের জন্য SQLite আছে। প্রোডাকশনে `prisma/schema.prisma`-তে `provider = "sqlite"` বদলে `"postgresql"` করুন, `DATABASE_URL` পয়েন্ট করুন এবং `bun run db:push` চালান।

### পেমেন্ট প্রবাহ (কখনো ভুয়া করা হয় না)

১. **সিওডি** — অর্ডার `PENDING`; অ্যাডমিন ডেলিভারড করলে পেমেন্ট স্বয়ংক্রিয়ভাবে `PAID`।
২. **বিকাশ / এসএসএলকমার্জ / ব্যাংক (ম্যানুয়াল যাচাই)** — কাস্টমার নির্ধারিত মার্চেন্ট নম্বরে টাকা পাঠিয়ে চেকআউটে ট্রানজেকশন আইডি (+ প্রেরকের নম্বর) দেয়। অর্ডার ও পেমেন্ট `AWAITING_VERIFICATION` থাকে — **কখনো স্বয়ংক্রিয়ভাবে 'পরিশোধিত' হয় না**। অ্যাডমিন যাচাই করলে অর্ডার `CONFIRMED` হয়।
৩. **বাতিল** করলে স্টক ফেরত আসে; পরিশোধিত অনলাইন অর্ডার `REFUNDED` হয়; অনুমোদিত রিটার্ন সম্পন্ন হলেও রিফান্ড + স্টক রিস্টোর হয়।

### গাইডসমূহ

- [লোকাল সেটআপ গাইড](docs/SETUP.md)
- [ভার্সেল ডিপ্লয়মেন্ট গাইড](docs/DEPLOYMENT.md)
- [পেমেন্ট গেটওয়ে সেটআপ — এসএসএলকমার্জ ও বিকাশ](docs/PAYMENTS.md)
- [ডেটাবেজ ব্যাকআপ ও রিকভারি](docs/BACKUP.md)

---

<div align="center">

**LUXEVA** — Elegance Beyond Time · কালের অতীত রূপের নিখুঁত প্রতিধ্বনি

Crafted by **7one Studio**

</div>

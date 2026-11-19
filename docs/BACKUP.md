# LUXEVA — Database Backup & Recovery · ডেটাবেজ ব্যাকআপ ও রিকভারি

## English

### What to back up

| Item | Location | Priority |
|---|---|---|
| Database | `DATABASE_URL` target (default `db/custom.db`) | Critical |
| Uploaded media | `uploads/` | High |
| `.env` secrets | `.env` (store separately, never in repo) | Critical |
| Image pool manifest | `data/image-pool.json` | Low (re-seedable) |

### SQLite (local / single-server)

**Manual backup**

```bash
# Safe, online-consistent snapshot (no lock needed with WAL):
sqlite3 db/custom.db ".backup 'backups/luxeva-$(date +%F).db'"

# Or simply stop the server and copy the file:
cp db/custom.db "backups/luxeva-$(date +%F).db"
```

**Automated daily backup (cron)**

```bash
# crontab -e  →  every day 03:00, keep 30 days
0 3 * * * cd /path/to/my-project && mkdir -p backups && sqlite3 db/custom.db ".backup backups/luxeva-$(date +\%F).db" && find backups -name "luxeva-*.db" -mtime +30 -delete
```

**Restore**

```bash
# Stop the app, then:
cp backups/luxeva-2025-01-15.db db/custom.db
bun run db:generate      # optional; client schema unchanged
```

**Verify a backup**

```bash
sqlite3 backups/luxeva-2025-01-15.db "PRAGMA integrity_check; SELECT COUNT(*) FROM Product; SELECT COUNT(*) FROM Order;"
```

### PostgreSQL (production)

**Backup**

```bash
pg_dump "$DATABASE_URL" -Fc -f backups/luxeva-$(date +%F).dump
# Vercel Postgres / Neon: use their dashboard "branch/backup" or pg_dump against the pooled connection string.
```

**Restore**

```bash
pg_restore --clean --if-exists -d "$DATABASE_URL" backups/luxeva-2025-01-15.dump
```

**Recurring**: enable managed backups (Vercel Postgres/Neon) or run the `pg_dump` cron above; retain at least 30 daily + 12 monthly snapshots off-site (S3/R2).

### Uploaded media

- Single server: `rsync -a uploads/ backup-host:/backups/uploads/`
- Cloudinary/S3 (recommended on serverless): the provider keeps its own durability; periodically export a URL manifest:

```bash
sqlite3 db/custom.db "SELECT url FROM ProductImage;" > backups/image-manifest-$(date +%F).txt
```

### Disaster-recovery runbook

1. Restore the latest DB snapshot (commands above).
2. Restore `uploads/` (or confirm Cloudinary URLs still resolve).
3. `bun run db:generate` if the Prisma client was wiped.
4. Start the app; log in as admin; spot-check Admin → Overview numbers.
5. Verify a recent order renders in Admin → Orders.

---

## বাংলা

### যা যা ব্যাকআপ করবেন

| আইটেম | অবস্থান | গুরুত্ব |
|---|---|---|
| ডেটাবেজ | `DATABASE_URL` টার্গেট (ডিফল্ট `db/custom.db`) | অত্যাবশ্যক |
| আপলোড করা মিডিয়া | `uploads/` | উচ্চ |
| `.env` সিক্রেট | `.env` (রিপোতে কখনো নয়) | অত্যাবশ্যক |
| ইমেজ ম্যানিফেস্ট | `data/image-pool.json` | কম (রি-সিড করা যায়) |

### SQLite (লোকাল / একক সার্ভার)

**ম্যানুয়াল ব্যাকআপ**

```bash
sqlite3 db/custom.db ".backup 'backups/luxeva-$(date +%F).db'"
```

**প্রতিদিন স্বয়ংক্রিয় ব্যাকআপ (cron)**

```bash
# crontab -e  →  প্রতিদিন ভোর ৩টায়, ৩০ দিন সংরক্ষণ
0 3 * * * cd /path/to/my-project && mkdir -p backups && sqlite3 db/custom.db ".backup backups/luxeva-$(date +\%F).db" && find backups -name "luxeva-*.db" -mtime +30 -delete
```

**রিস্টোর**

```bash
# অ্যাপ বন্ধ করে:
cp backups/luxeva-2025-01-15.db db/custom.db
```

**ব্যাকআপ যাচাই**

```bash
sqlite3 backups/luxeva-2025-01-15.db "PRAGMA integrity_check; SELECT COUNT(*) FROM Product;"
```

### PostgreSQL (প্রোডাকশন)

```bash
# ব্যাকআপ
pg_dump "$DATABASE_URL" -Fc -f backups/luxeva-$(date +%F).dump

# রিস্টোর
pg_restore --clean --if-exists -d "$DATABASE_URL" backups/luxeva-2025-01-15.dump
```

ভার্সেল পোস্টগ্রেস / Neon ব্যবহার করলে ড্যাশবোর্ডের managed backup চালু করুন বা উপরের `pg_dump` cron ব্যবহার করুন; অন্তত ৩০টি দৈনিক + ১২টি মাসিক স্ন্যাপশট অফ-সাইটে (S3/R2) রাখুন।

### আপলোড মিডিয়া

- একক সার্ভার: `rsync -a uploads/ backup-host:/backups/uploads/`
- Cloudinary/S3: প্রোভাইডার নিজেই স্থায়িত্ব রাখে; মাঝে মাঝে ইউআরএল ম্যানিফেস্ট এক্সপোর্ট করুন:

```bash
sqlite3 db/custom.db "SELECT url FROM ProductImage;" > backups/image-manifest-$(date +%F).txt
```

### দুর্যোগ পুনরুদ্ধারের ধাপ

১. সর্বশেষ DB স্ন্যাপশট রিস্টোর করুন
২. `uploads/` রিস্টোর করুন (বা Cloudinary ইউআরএল ঠিক আছে কিনা দেখুন)
৩. `bun run db:generate` চালান
৪. অ্যাপ চালু করে অ্যাডমিন → ওভারভিউ ও অর্ডার যাচাই করুন

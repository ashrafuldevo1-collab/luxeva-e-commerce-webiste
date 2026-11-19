# LUXEVA — Payment Gateway Setup (SSLCommerz & bKash) · পেমেন্ট গেটওয়ে সেটআপ

## English

### How LUXEVA handles payments today

LUXEVA ships with a **fully working manual verification flow** — the standard practice for high-value fashion retail in Bangladesh — plus **integration-ready hooks** for automatic gateways:

| Method | Status | Flow |
|---|---|---|
| Cash on Delivery | ✅ Fully working | Order `PENDING` → admin marks Delivered → payment `PAID` |
| bKash (manual) | ✅ Fully working | Customer sends money to your merchant number, enters Transaction ID → order `AWAITING_VERIFICATION` → admin verifies → `CONFIRMED` |
| Bank transfer (manual) | ✅ Fully working | Same verification flow |
| SSLCommerz / bKash (tokenized) | 🔌 Integration-ready | Server holds the credential slots; see below |

> **Never faked:** an unverified payment is never shown as "Paid" anywhere in the UI or database. Verification is an explicit admin action and is written to the audit log.

### Configure the manual flow (no code)

1. Admin → **Website CMS → Payment**
2. Set your **bKash merchant number**, bank account info and bilingual instructions — customers see these at checkout.
3. Toggle **COD enabled** / **Online enabled** as you prefer.

The checkout, order state machine, transaction-ID capture and admin verification UI all work out of the box.

### Going live with bKash Tokenized Checkout

1. Apply at **developer.bka.sh** (merchant account required).
2. Collect `APP_KEY`, `APP_SECRET`, `USERNAME`, `PASSWORD`; set them in `.env` (`BKASH_*`, `BKASH_SANDBOX=false` for production).
3. Implement the callback endpoint (suggested: `src/app/api/payments/bkash/callback/route.ts`):
   - `POST /checkout/create` → bKash `/tokenized/checkout/create` → redirect customer to bKash
   - bKash calls your **callback URL** → execute payment → on success set `paymentStatus = PAID` on the order's Payment + Order (mirror what Admin verification does), else `FAILED`
4. Verify webhooks with the request signature bKash provides before trusting them.

### Going live with SSLCommerz

1. Register at **developer.sslcommerz.com** (sandbox first).
2. Set `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_SANDBOX=false`.
3. Implement session + IPN:
   - `POST /api/payments/sslcommerz/init` → `init` API with `val_id` handling → redirect to hosted page
   - Register your `SSLCOMMERZ_IPN_URL`; validate the IPN with SSLCommerz's validation endpoint (`/validator/api/validationserverAPI.php?val_id=…`) before marking `PAID`
4. Refunds: use the refund API, then set the order `paymentStatus = REFUNDED` (the admin UI already supports the state).

**Security rules for whichever gateway you enable**
- Secrets only in server env vars — never in client code.
- Always validate amount + currency server-side against the order total before marking paid.
- Log every gateway callback to `ActivityLog`.

---

## বাংলা

### বর্তমান পেমেন্ট ব্যবস্থা

LUXEVA-তে **ম্যানুয়াল যাচাই প্রবাহ** সম্পূর্ণ কার্যকর — বাংলাদেশে হাই-ভ্যালু ফ্যাশন রিটেইলের প্রচলিত মান — এবং অটোমেটিক গেটওয়ের জন্য **ইন্টিগ্রেশন-রেডি হুক** আছে:

| পদ্ধতি | অবস্থা | প্রবাহ |
|---|---|---|
| ক্যাশ অন ডেলিভারি | ✅ সম্পূর্ণ কার্যকর | অর্ডার `PENDING` → অ্যাডমিন ডেলিভারড করলে পেমেন্ট `PAID` |
| বিকাশ (ম্যানুয়াল) | ✅ সম্পূর্ণ কার্যকর | কাস্টমার মার্চেন্ট নম্বরে পাঠিয়ে ট্রানজেকশন আইডি দেয় → `AWAITING_VERIFICATION` → অ্যাডমিন যাচাই → `CONFIRMED` |
| ব্যাংক ট্রান্সফার | ✅ সম্পূর্ণ কার্যকর | একই যাচাই প্রবাহ |
| এসএসএলকমার্জ / বিকাশ (টোকেনাইজড) | 🔌 ইন্টিগ্রেশন-রেডি | সার্ভারে ক্রেডেনশিয়াল স্লট প্রস্তুত |

> **কখনো ভুয়া নয়:** অযাচাইকৃত পেমেন্ট কোথাও "পরিশোধিত" দেখানো হয় না। যাচাই একটি সুনির্দিষ্ট অ্যাডমিন কার্যক্রম এবং অডিট লগে লেখা হয়।

### ম্যানুয়াল প্রবাহ কনফিগার (কোড ছাড়াই)

১. অ্যাডমিন → **ওয়েবসাইট সিএমএস → পেমেন্ট**
২. আপনার **বিকাশ মার্চেন্ট নম্বর**, ব্যাংক তথ্য ও দ্বিভাষিক নির্দেশনা দিন — চেকআউটে কাস্টমার এগুলো দেখবে।
৩. প্রয়োজনমতো **সিওডি / অনলাইন** চালু-বন্ধ করুন।

চেকআউট, অর্ডার স্টেট মেশিন, ট্রানজেকশন আইডি গ্রহণ ও অ্যাডমিন ভেরিফিকেশন ইউআই বক্সের বাইরেই কাজ করে।

### বিকাশ টোকেনাইজড চেকআউট লাইভ করা

১. **developer.bka.sh** এ আবেদন করুন (মার্চেন্ট অ্যাকাউন্ট লাগবে)।
২. `APP_KEY`, `APP_SECRET`, `USERNAME`, `PASSWORD` সংগ্রহ করে `.env`-এ `BKASH_*` সেট করুন (প্রোডাকশনে `BKASH_SANDBOX=false`)।
৩. কলব্যাক এন্ডপয়েন্ট তৈরি করুন: create → redirect → callback → execute → সফল হলে অর্ডারের Payment + Order `paymentStatus = PAID` (অ্যাডমিন যাচাই যা করে, ঠিক তাই), ব্যর্থ হলে `FAILED`।
৪. বিকাশের সিগনেচার যাচাই না করে কলব্যাকে বিশ্বাস করবেন না।

### এসএসএলকমার্জ লাইভ করা

১. **developer.sslcommerz.com** এ রেজিস্টার (আগে স্যান্ডবক্স)।
২. `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_SANDBOX=false` সেট করুন।
৩. init API দিয়ে হোস্টেড পেজে রিডাইরেক্ট; **IPN** ইউআরএল রেজিস্টার করে SSLCommerz ভ্যালিডেটর এন্ডপয়েন্ট দিয়ে `val_id` যাচাই করার পরেই `PAID` করুন।
৪. রিফান্ড: রিফান্ড API ব্যবহার করে অর্ডার `paymentStatus = REFUNDED` করুন (অ্যাডমিন ইউআই এই স্টেট সমর্থন করে)।

**নিরাপত্তা নিয়ম**
- সিক্রেট শুধু সার্ভার এনভায়রনমেন্টে — ক্লায়েন্ট কোডে কখনো নয়।
- `PAID` করার আগে সার্ভারে অ্যামাউন্ট ও কারেন্সি অর্ডারের টোটালের সাথে মিলিয়ে নিন।
- প্রতিটি গেটওয়ে কলব্যাক `ActivityLog` এ লিখুন।

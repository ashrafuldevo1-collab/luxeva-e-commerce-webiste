# Task 5-d — Admin Dashboard UI (LUXEVA)

## Status: COMPLETE

## Files created (all under `src/components/admin/`, all `"use client"`)

| File | Default export | Purpose |
|---|---|---|
| `admin-ui.tsx` | — | Shared primitives: `AdminTab`, `AdminUser`, `GOLD_BTN`, `errMsg`, `useDebouncedValue`, `AdminPageHead`, `StatCard`, `StatusBadge`, `MethodChip`, `ConfirmButton` (AlertDialog), `Field`, `Th`, `Td`, `Pagination`, `SearchInput`, `TableSkeleton` |
| `image-upload.tsx` | `ImageUpload` | Dropzone/click uploader → POST `/api/admin/upload`; also named export `UploadButton` (compact, used in CMS/dialogs) |
| `login.tsx` | `AdminLogin` | Dark luxury login card; POST `/api/admin/login`; inline error; demo-credentials hint box; toast "Welcome back, {name}" |
| `admin-app.tsx` | `AdminApp` (**named + default** — `app.tsx` imports `{ AdminApp }`) | Auth phases (checking/signedOut/in), fixed w-60 dark sidebar `#0e0c09` + gold accents, mobile Sheet nav, sticky topbar (title + pending-orders badge + unread-mail dot), tab state routing, badge counts from `/api/admin/stats` (mount + on overview return + 60s interval while on overview), sign out |
| `overview.tsx` | `AdminOverview` | 6 KPI StatCards, recharts gold AreaChart (revenueByDay, h-260, custom tooltip formatPrice), Best Sellers, Low Stock (red ≤2 / amber ≤4 + View→Products), Recent Orders table (View→Orders), Recent Transactions (from recentOrders.payments), 4 stat chips linking to tabs |
| `products.tsx` | `AdminProducts` | Debounced search, status + category filters, pagination; delete via AlertDialog; active Switch PATCH; `ProductFormDialog` with tabs Content / Media / Variants / Specs & Flags: bilingual fields, slug auto-hint, category grouped select, gallery w/ reorder + altEn/altBn, colour+size matrix with presets (Clothing XS-XL, Shoes EU 36–44, One Size), per-chip stock inputs, total stock, specs rows editor + Copy EN→BN, 5 flag switches; validation (nameEn/nameBn/price/categoryId, ≥1 image, ≥1 variant) with inline errors |
| `orders.tsx` | `AdminOrders` | Search + status + paymentStatus filters, paginated table, row→detail dialog: customer block, items, totals, payment block w/ provider/transactionId/senderNumber chips, AWAITING_VERIFICATION gold alert (Verify=PATCH paymentStatus PAID w/ optional `transactionId` override, Reject=FAILED), returns block w/ Approve/Reject/Complete(adminNote+refundAmount), status Select flow + Cancelled via red AlertDialog w/ cancelReason, trackingNote textarea |
| `customers.tsx` | `AdminCustomers` | Search, table (orders count, totalSpent, status, joined), detail dialog (profile, addresses, compact orders), block/unblock Switch → controlled AlertDialog confirm → PATCH status |
| `categories.tsx` | `AdminCategories` | Tree table (parent bold, children L-shaped indent), productCount, active Switch, edit dialog (bilingual, slug, desc, parent select, sortOrder, image upload), delete → server 409 message surfaced in toast |
| `collections.tsx` | `AdminCollections` | Card grid (cover, name, subtitle, year/season badges, featured switch inline, productCount), edit dialog w/ coverImage upload + isFeatured/isActive switches, delete |
| `coupons.tsx` | `AdminCoupons` | Table: mono code, type chip, value (x% / ৳), minOrder, usage (n/max or ∞), window formatDate, active Switch; edit dialog (PERCENT validation ≤100, date inputs, maxUses 0=unlimited) |
| `reviews.tsx` | `AdminReviews` | Tabs Pending/Approved/All (`approved=false|true|all`), diamond rating squares (rotated 45°, gold fill), expandable comment rows, Approve/Reject PATCH isApproved, delete |
| `returns.tsx` | `AdminReturns` | Status filter, cards: orderNumber/customer (from `r.order`), reason/details, per-status actions: REQUESTED→Approve/Reject, APPROVED→Complete form (adminNote + refundAmount), adminNote shown |
| `messages.tsx` | `AdminMessages` | Unread bold + gold dot, click→read dialog (mailto), auto-marks read on open, mark unread toggle, delete |
| `newsletter.tsx` | `AdminNewsletter` | Count header, table (email, date, status chip), client-side CSV blob export |
| `cms.tsx` | `AdminCMS` | Left rail, 15 sections; draft state per dotted settings key; pane-level "Save Section" → PUT `{settings:{key:value}}`; dirty via JSON compare vs pristine build from settings; helpers Bi/Pair/Str/NumF/SwitchRow/ImgField; array editors w/ move up/down + add/remove for hero.slides, lookbook.items, campaigns.items, faq.items; about values (4 rows); social 6 links; policies hint (blank lines = paragraphs, CAPS = subheads) |
| `activity.tsx` | `AdminActivity` | Icon by actorType (ShieldCheck admin gold / User customer / Cog system), mono action, entity→id, meta truncated w/ title attr, formatDate, Load More (+50) |

## Contract assumptions the backend (Task 5-a) MUST honor

1. **Auth**: `POST /api/admin/login` `{email,password}` → `{admin:{id,name,email,role}}` or 401 `{error}`; `GET /api/admin/me` → `{admin}` or 401 (any non-ok treated as signed-out); `POST /api/admin/logout` → `{ok}`. Cookie session (`credentials: same-origin`).
2. **Products POST/PATCH**: body keys exactly `nameEn,nameBn,slug,sku,shortDescEn,shortDescBn,descEn,descBn,materialEn,materialBn,specsEn,specsBn,price,salePrice,categoryId,collectionId,images,variants,featured,isNew,isBestSeller,isLimited,isActive`. Optional strings may arrive as `null` (salePrice, collectionId, altEn/altBn, colorHex, descs). `images=[{url,altEn,altBn}]` (no ids) and `variants=[{size,color,colorHex,stock}]` REPLACE on PATCH. `slug` and `sku` omitted (undefined) when empty — backend should auto-generate. Empty specs arrays are sent as `[]`.
3. **Upload**: `POST /api/admin/upload` multipart field `file` → `{url:"/api/media/..."}`; URL is used directly in `<img src>`.
4. **Orders detail**: `GET /api/admin/orders/{id}` returns order with `payments[]` and `returns[]` (list includes `items[]`). `PATCH /api/admin/orders/{id}` accepts `{status?, paymentStatus?, trackingNote?, cancelReason?, transactionId?}` — **`transactionId` is an extra** (used when verifying AWAITING_VERIFICATION payments); backend should write it onto the payment record. Response returns the updated `{order}`.
5. **Returns**: `GET /api/admin/returns?status=` rows include `order:{orderNumber,fullName}`; `PATCH /api/admin/returns/{id}` `{status:"APPROVED"|"REJECTED"|"COMPLETED", adminNote?, refundAmount?}` → `{returnRequest}`.
6. **Customers**: list rows carry `orderCount` + `totalSpent`; detail `{customer}` includes `orders[]` and `addresses[]`; `PATCH {status:"ACTIVE"|"BLOCKED"}` → `{customer}`.
7. **Settings CMS**: `GET /api/admin/settings` → `{settings}` keyed by dotted keys (`site.announcement`, `hero.slides`, …). `PUT` accepts a **partial subset** `{settings:{key: value}}` and must deep-merge; response `{settings}`. Values are JSON (arrays/objects/booleans/numbers).
8. **Categories**: delete may return **409 `{error}`** when products exist — UI surfaces `error` in a toast. `productCount` expected on list rows (optional). Categories may arrive nested (`children[]`) or flat (`parentId`) — UI normalizes both.
9. **Reviews**: `approved` query param accepts `all|true|false`; rows include `product:{nameEn,nameBn,slug}` (optional).
10. **Activity**: `GET /api/admin/activity?limit=N` → `{logs}`; UI requests 50, then 100, 150… (Load More); rows include `actorType` (string containing "admin"/"customer"/system), `meta` as JSON **string**.
11. **Pagination envelope** everywhere: `{items,total,page,pageSize,pages}` with `page` 1-based.
12. All mutations return the updated entity so the UI can update in place; failures return `{error}` with proper status codes.

## Notes for the next agent
- Gold button styling constant `GOLD_BTN` in `admin-ui.tsx`; statuses/methods all mapped in `admin-ui.tsx` (add new statuses there).
- `app.tsx` renders `<AdminApp />` for hash route `#/admin` — no router changes needed; admin sub-nav is component-state tabs by design.
- No emojis, no alert/confirm(), toasts via sonner only; dialogs capped `max-h-[85vh] overflow-y-auto`; touch targets ≥ 40px (`size-10` icon buttons).

// ─────────────────────────────────────────────────────────────
// LUXEVA — Database seed
// Run: bun prisma/seed.ts
// Creates: admin, demo customer, categories, collections, 38
// products (unique images), reviews, coupons, CMS settings and
// realistic demo orders for the admin dashboard.
// ─────────────────────────────────────────────────────────────
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { readFileSync } from "fs";
import { resolve } from "path";
import {
  demoCategories,
  demoCollections,
  demoProducts,
  demoReviews,
  demoCoupons,
} from "../src/lib/demo-content";
import { defaultSettings } from "../src/lib/demo-settings";

const db = new PrismaClient();

interface PoolImg { url: string; w: number; h: number }
type Pool = Record<string, PoolImg[]>;

function loadPool(): Pool {
  const p = resolve(__dirname, "../data/image-pool.json");
  return JSON.parse(readFileSync(p, "utf-8"));
}

// ─── image assignment with global uniqueness guarantee ───
const usedUrls = new Set<string>();
let pool: Pool;

function takeFrom(keys: string[], preferPortrait = false): PoolImg | null {
  for (const key of keys) {
    const list = pool[key] ?? [];
    const idx = preferPortrait
      ? list.findIndex((i) => !usedUrls.has(i.url) && i.h > i.w)
      : -1;
    const found =
      idx >= 0
        ? list[idx]
        : list.find((i) => !usedUrls.has(i.url) && (preferPortrait ? i.h >= i.w : true)) ??
          list.find((i) => !usedUrls.has(i.url));
    if (found) {
      usedUrls.add(found.url);
      return found;
    }
  }
  return null;
}

function fallback(...extraKeys: string[]): PoolImg | null {
  return takeFrom(extraKeys, false);
}

const EDITORIAL_FALLBACK = ["lookbook", "lifestyle", "hero", "boutique"];

async function main() {
  pool = loadPool();
  console.log(`Image pool loaded: ${Object.values(pool).flat().length} images`);

  // Wipe in dependency order
  await db.$transaction([
    db.returnRequest.deleteMany(),
    db.payment.deleteMany(),
    db.orderItem.deleteMany(),
    db.order.deleteMany(),
    db.cartItem.deleteMany(),
    db.cart.deleteMany(),
    db.review.deleteMany(),
    db.productImage.deleteMany(),
    db.productVariant.deleteMany(),
    db.product.deleteMany(),
    db.collection.deleteMany(),
    db.category.deleteMany(),
    db.coupon.deleteMany(),
    db.session.deleteMany(),
    db.shippingAddress.deleteMany(),
    db.contactMessage.deleteMany(),
    db.newsletterSubscriber.deleteMany(),
    db.activityLog.deleteMany(),
    db.websiteSettings.deleteMany(),
    db.customer.deleteMany(),
    db.adminUser.deleteMany(),
  ]);

  // ─── Admin & demo customer ───
  const adminHash = await bcrypt.hash("LUXEVA#Admin2025", 12);
  const admin = await db.adminUser.create({
    data: {
      email: "admin@luxeva.com",
      passwordHash: adminHash,
      name: "Atelier Director",
      role: "SUPER_ADMIN",
    },
  });

  const clientHash = await bcrypt.hash("Client#2025", 12);
  const customer = await db.customer.create({
    data: {
      email: "client@luxeva.com",
      passwordHash: clientHash,
      name: "Farhana Rahman",
      phone: "01712345678",
    },
  });
  await db.shippingAddress.create({
    data: {
      customerId: customer.id,
      label: "Home",
      fullName: "Farhana Rahman",
      phone: "01712345678",
      addressLine: "Apt 6B, Lakeview Residence, Road 4, Dhanmondi",
      city: "Dhaka",
      postalCode: "1205",
      isDefault: true,
    },
  });

  // ─── Categories (two passes: parents, then children) ───
  const catIds = new Map<string, string>();
  for (const c of demoCategories.filter((c) => !c.parent)) {
    const row = await db.category.create({
      data: {
        slug: c.slug, nameEn: c.nameEn, nameBn: c.nameBn,
        descriptionEn: c.descriptionEn, descriptionBn: c.descriptionBn,
        sortOrder: c.sortOrder,
      },
    });
    catIds.set(c.slug, row.id);
  }
  for (const c of demoCategories.filter((c) => c.parent)) {
    const row = await db.category.create({
      data: {
        slug: c.slug, nameEn: c.nameEn, nameBn: c.nameBn,
        parentId: catIds.get(c.parent!), sortOrder: c.sortOrder,
      },
    });
    catIds.set(c.slug, row.id);
  }

  // ─── Collections ───
  const colIds = new Map<string, string>();
  const colCoverTokens: Array<{ slug: string; poolKey: string }> = [
    { slug: "eclat-dor", poolKey: "hero" },
    { slug: "ivory-reverie", poolKey: "women_campaign" },
    { slug: "noir-atelier", poolKey: "lookbook" },
    { slug: "la-riviera", poolKey: "lifestyle" },
    { slug: "heritage-icons", poolKey: "boutique" },
  ];
  for (const c of demoCollections) {
    const token = colCoverTokens.find((t) => t.slug === c.slug)!;
    const img = takeFrom([token.poolKey, ...EDITORIAL_FALLBACK], false)!;
    const row = await db.collection.create({
      data: {
        slug: c.slug, nameEn: c.nameEn, nameBn: c.nameBn,
        subtitleEn: c.subtitleEn, subtitleBn: c.subtitleBn,
        descriptionEn: c.descriptionEn, descriptionBn: c.descriptionBn,
        coverImage: img.url, year: c.year, season: c.season,
        isFeatured: c.isFeatured, sortOrder: c.sortOrder,
      },
    });
    colIds.set(c.slug, row.id);
  }

  // ─── Products ───
  const productRows = new Map<string, { id: string; nameEn: string; price: number }>();
  for (const p of demoProducts) {
    const gallery: PoolImg[] = [];
    const nImages = 3;
    for (let i = 0; i < nImages; i++) {
      const img =
        takeFrom(p.pools, i === 0) ??
        fallback(...p.pools, ...EDITORIAL_FALLBACK);
      if (img) gallery.push(img);
    }
    const sku = p.sku;
    const row = await db.product.create({
      data: {
        slug: p.slug, sku,
        nameEn: p.nameEn, nameBn: p.nameBn,
        shortDescEn: p.shortDescEn, shortDescBn: p.shortDescBn,
        descEn: p.descEn, descBn: p.descBn,
        materialEn: p.materialEn, materialBn: p.materialBn,
        specsEn: JSON.stringify(p.specs), specsBn: JSON.stringify(p.specs),
        price: p.price, salePrice: p.salePrice ?? null,
        categoryId: catIds.get(p.category)!,
        collectionId: p.collection ? colIds.get(p.collection)! : null,
        featured: !!p.featured, isNew: !!p.isNew,
        isBestSeller: !!p.bestSeller, isLimited: !!p.limited,
        soldCount: 15 + ((p.price % 7) * 9) % 120,
        images: {
          create: gallery.map((g, i) => ({
            url: g.url, sort: i,
            altEn: `${p.nameEn} — view ${i + 1}`,
            altBn: `${p.nameBn} — দৃশ্য ${i + 1}`,
          })),
        },
        variants: {
          create: p.variants.map((v, i) => ({
            size: v.size, color: v.color, colorHex: v.colorHex,
            stock: v.stock, sku: `${sku}-${i + 1}`,
          })),
        },
      },
      include: { variants: true },
    });
    productRows.set(p.slug, { id: row.id, nameEn: row.nameEn, price: row.price });
  }

  // ─── Reviews (approved) + rating aggregation ───
  for (const r of demoReviews) {
    const prod = productRows.get(r.productSlug);
    if (!prod) continue;
    await db.review.create({
      data: {
        productId: prod.id, authorName: r.authorName, rating: r.rating,
        title: r.titleEn, comment: r.commentEn, isApproved: true,
      },
    });
  }
  for (const [, prod] of productRows) {
    const agg = await db.review.aggregate({
      where: { productId: prod.id, isApproved: true },
      _avg: { rating: true }, _count: { rating: true },
    });
    if (agg._count.rating > 0) {
      await db.product.update({
        where: { id: prod.id },
        data: { ratingAvg: Math.round((agg._avg.rating ?? 0) * 10) / 10, ratingCount: agg._count.rating },
      });
    }
  }

  // Pending review (for admin moderation demo)
  const pendProd = productRows.get("eclat-eau-de-parfum")!;
  await db.review.create({
    data: {
      productId: pendProd.id, authorName: "Pending Client",
      rating: 5, title: "My new signature",
      comment: "The saffron opening is stunning and the drydown lasts a full workday. Packaging felt like a ceremony.",
      isApproved: false,
    },
  });

  // ─── Coupons ───
  for (const c of demoCoupons) {
    await db.coupon.create({ data: { ...c } as never });
  }

  // ─── CMS settings (resolve IMG tokens with real pool images) ───
  function resolveToken(token: string): string {
    if (!token.startsWith("IMG:")) return token;
    const spec = token.slice(4);
    if (spec.includes(".")) {
      const [key, idx] = spec.split(".");
      const list = pool[key] ?? [];
      const item = list[Number(idx)] ?? takeFrom([key, ...EDITORIAL_FALLBACK]);
      return item?.url ?? "";
    }
    switch (spec) {
      case "hero1": return (takeFrom(["hero"], false) ?? fallback("lifestyle"))!.url;
      case "hero2": return (takeFrom(["hero", "men_suit"], false) ?? fallback("men_suit"))!.url;
      case "hero3": return (takeFrom(["hero", "women_campaign"], false) ?? fallback("women_campaign"))!.url;
      case "womenMain": return (takeFrom(["women_campaign"], true) ?? fallback("women_style"))!.url;
      case "womenSub": return (takeFrom(["women_style"], true) ?? fallback("women_dress"))!.url;
      case "menMain": return (takeFrom(["men_suit"], true) ?? fallback("men_style"))!.url;
      case "storyImg": return (takeFrom(["boutique"], false) ?? fallback("lifestyle"))!.url;
      case "storyImg2": return (takeFrom(["boutique", "lifestyle"], false) ?? fallback("lookbook"))!.url;
      case "limitedImg": return (takeFrom(["jewelry"], true) ?? fallback("watches"))!.url;
      default: return (takeFrom([spec, ...EDITORIAL_FALLBACK]) ?? fallback("lifestyle"))!.url;
    }
  }

  function deepResolve(v: unknown): unknown {
    if (typeof v === "string") return resolveToken(v);
    if (Array.isArray(v)) return v.map(deepResolve);
    if (v && typeof v === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(v)) out[k] = deepResolve(val);
      return out;
    }
    return v;
  }

  for (const [key, value] of Object.entries(defaultSettings)) {
    const resolved = deepResolve(value);
    await db.websiteSettings.create({
      data: { key, value: JSON.stringify(resolved) },
    });
  }

  // Lookbook / campaigns tokens are array-index based and resolved by deepResolve ✓

  // ─── Demo orders ───
  const duchess = productRows.get("duchess-quilted-handbag")!;
  const coat = productRows.get("lumiere-tailored-wool-coat")!;
  const watch = productRows.get("heritage-or-automatic-39")!;
  const scarf = productRows.get("perle-silk-scarf")!;

  async function makeImage(productId: string) {
    const img = await db.productImage.findFirst({ where: { productId }, orderBy: { sort: "asc" } });
    return img?.url ?? null;
  }

  const daysAgo = (n: number) => new Date(Date.now() - n * 864e5);

  // Order 1 — delivered, COD (demo customer), 12 days ago
  {
    const i1 = await makeImage(duchess.id);
    const i2 = await makeImage(coat.id);
    const subtotal = duchess.price + coat.price;
    const shipping = 0; // over threshold
    const tax = Math.round(subtotal * 0.05);
    const order = await db.order.create({
      data: {
        orderNumber: "LXV-20250112-0431",
        customerId: customer.id,
        email: "client@luxeva.com", fullName: "Farhana Rahman",
        phone: "01712345678",
        addressLine: "Apt 6B, Lakeview Residence, Road 4, Dhanmondi",
        city: "Dhaka", postalCode: "1205",
        subtotal, discount: 0, shippingCost: shipping, tax, total: subtotal + shipping + tax,
        paymentMethod: "COD", paymentStatus: "PAID",
        status: "DELIVERED",
        createdAt: daysAgo(12), paidAt: daysAgo(12), deliveredAt: daysAgo(9),
        items: {
          create: [
            { productId: duchess.id, nameEn: duchess.nameEn, nameBn: "ডাচেস কুইল্টেড লেদার হ্যান্ডব্যাগ", image: i1, size: "One Size", color: "Noir", price: duchess.price, qty: 1 },
            { productId: coat.id, nameEn: coat.nameEn, nameBn: "লুমিয়ের টেইলোর্ড উল কোট", image: i2, size: "M", color: "Camel", price: coat.price, qty: 1 },
          ],
        },
        payments: {
          create: [{ method: "COD", provider: "MANUAL", status: "VERIFIED", amount: subtotal + shipping + tax, verifiedAt: daysAgo(12), verifiedBy: admin.id }],
        },
      },
    });
    await db.returnRequest.create({
      data: { orderId: order.id, reason: "The coat is slightly loose", details: "Would prefer size S instead of M. The handbag is perfect.", status: "REQUESTED" },
    });
    await db.orderItem.updateMany({
      where: { orderId: order.id, productId: coat.id },
      data: {},
    });
  }

  // Order 2 — shipped, bKash awaiting verification (guest), 3 days ago
  {
    const i1 = await makeImage(watch.id);
    const i2 = await makeImage(scarf.id);
    const subtotal = watch.price + scarf.price;
    const shipping = 0;
    const tax = Math.round(subtotal * 0.05);
    await db.order.create({
      data: {
        orderNumber: "LXV-20250204-0127",
        email: "zahin.t@gmail.com", fullName: "Zahin Tasnim",
        phone: "01886543210",
        addressLine: "House 12, Road 7, Sector 4, Uttara",
        city: "Dhaka", postalCode: "1230",
        notes: "Please gift wrap the watch.",
        subtotal, discount: 0, shippingCost: shipping, tax, total: subtotal + shipping + tax,
        paymentMethod: "ONLINE_BKASH", paymentStatus: "AWAITING_VERIFICATION",
        status: "PENDING",
        createdAt: daysAgo(3),
        items: {
          create: [
            { productId: watch.id, nameEn: watch.nameEn, nameBn: "হেরিটেজ ওর অটোমেটিক ৩৯মিমি", image: i1, size: "One Size", color: "Champagne", price: watch.price, qty: 1 },
            { productId: scarf.id, nameEn: scarf.nameEn, nameBn: "পার্ল দিভোয়ার সিল্ক স্কার্ফ", image: i2, size: "One Size", color: "Ivory", price: scarf.price, qty: 1 },
          ],
        },
        payments: {
          create: [{ method: "ONLINE_BKASH", provider: "BKASH", status: "AWAITING_VERIFICATION", amount: subtotal + shipping + tax, transactionId: "8N7D2K9QX1", senderNumber: "01886543210" }],
        },
      },
    });
  }

  // Order 3 — pending, COD (guest), today
  {
    const bag = productRows.get("eclat-gold-chain-bag")!;
    const i1 = await makeImage(bag.id);
    const subtotal = bag.price;
    const shipping = 0;
    const tax = Math.round(subtotal * 0.05);
    await db.order.create({
      data: {
        orderNumber: "LXV-20250207-0518",
        email: "priya.d@outlook.com", fullName: "Priya Das",
        phone: "01912468357",
        addressLine: "Flat B4, Nasirabad Housing Society, Chittagong",
        city: "Chittagong", postalCode: "4000",
        subtotal, discount: 0, shippingCost: shipping, tax, total: subtotal + shipping + tax,
        paymentMethod: "COD", paymentStatus: "PENDING",
        status: "PENDING",
        createdAt: new Date(),
        items: {
          create: [{ productId: bag.id, nameEn: bag.nameEn, nameBn: "একলা মিনি গোল্ড-চেইন শোল্ডার ব্যাগ", image: i1, size: "One Size", color: "Champagne", price: bag.price, qty: 1 }],
        },
        payments: {
          create: [{ method: "COD", provider: "MANUAL", status: "PENDING", amount: subtotal + shipping + tax }],
        },
      },
    });
  }

  // ─── Newsletter & contact demo rows ───
  await db.newsletterSubscriber.createMany({
    data: [
      { email: "mahira.z@gmail.com" },
      { email: "arif.chowdhury@outlook.com" },
      { email: "sonia.i@yahoo.com" },
      { email: "nabil.h@gmail.com" },
    ].map((r) => r as { email: string }),
  });
  await db.contactMessage.createMany({
    data: [
      { name: "Rehana Parvin", email: "rehana.p@gmail.com", subject: "Restock — Duchess bag in Bordeaux", message: "Hello — will the Duchess handbag in Bordeaux be restocked before Eid? I have been waiting since December. Warm regards, Rehana" },
      { name: "Daniyal Karim", email: "daniyal.k@gmail.com", subject: "International shipping to Dubai", message: "I would like to order the Sovereign suit and have it shipped to Dubai. Is that possible, and what would shipping cost?" },
    ],
  });

  // ─── Activity log seed ───
  await db.activityLog.createMany({
    data: [
      { actorType: "SYSTEM", action: "DATABASE_SEEDED", entity: "system", meta: JSON.stringify({ products: demoProducts.length }) },
      { actorType: "ADMIN", actorId: admin.id, actorName: admin.name, action: "ADMIN_LOGIN", entity: "auth", meta: JSON.stringify({ email: admin.email }) },
    ],
  });

  console.log("Seed complete:");
  console.log(`  ${demoCategories.length} categories, ${demoCollections.length} collections`);
  console.log(`  ${demoProducts.length} products, ${demoReviews.length + 1} reviews`);
  console.log(`  ${usedUrls.size} unique images used`);
  console.log("  Admin: admin@luxeva.com / LUXEVA#Admin2025");
  console.log("  Client: client@luxeva.com / Client#2025");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());

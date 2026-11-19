// ─────────────────────────────────────────────────────────────
// LUXEVA — zod validation schemas (server-side input validation)
// ─────────────────────────────────────────────────────────────
import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Invalid email");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name too short").max(80),
  email: emailSchema,
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  phone: z.string().trim().max(20).nullish(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const adminLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const addToCartSchema = z.object({
  productId: z.string().min(1),
  size: z.string().trim().min(1).max(24),
  color: z.string().trim().min(1).max(48),
  qty: z.number().int().min(1).max(20).default(1),
});

export const updateCartSchema = z.object({
  lineId: z.string().min(1),
  qty: z.number().int().min(0).max(20),
});

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: emailSchema,
  phone: z
    .string()
    .trim()
    .regex(/^(\+?880|0)?1[3-9]\d{8}$/, "Invalid Bangladeshi phone number"),
  addressLine: z.string().trim().min(6).max(300),
  city: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().max(20).nullish(),
  notes: z.string().trim().max(500).nullish(),
  couponCode: z.string().trim().max(40).nullish(),
  paymentMethod: z.enum(["COD", "ONLINE_BKASH", "ONLINE_SSLCOMMERZ", "BANK_TRANSFER"]),
  shippingMethod: z.enum(["STANDARD", "EXPRESS"]).default("STANDARD"),
  transactionId: z.string().trim().max(80).nullish(),
  senderNumber: z
    .string()
    .trim()
    .regex(/^(\+?880|0)?1[3-9]\d{8}$/, "Invalid phone number")
    .optional()
    .or(z.literal("")),
});

export const trackOrderSchema = z.object({
  orderNumber: z.string().trim().min(4).max(30),
  phone: z.string().trim().min(6).max(20),
});

export const returnRequestSchema = z.object({
  orderNumber: z.string().trim().min(4).max(30),
  phone: z.string().trim().min(6).max(20),
  reason: z.string().trim().min(4).max(200),
  details: z.string().trim().max(1000).nullish(),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  authorName: z.string().trim().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).nullish(),
  comment: z.string().trim().min(10, "Review too short").max(2000),
});

export const newsletterSchema = z.object({
  email: emailSchema,
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  subject: z.string().trim().max(120).nullish(),
  message: z.string().trim().min(10).max(3000),
});

export const couponValidateSchema = z.object({
  code: z.string().trim().min(1).max(40),
  subtotal: z.number().min(0),
});

// ─── Admin schemas ───

export const adminProductSchema = z.object({
  nameEn: z.string().trim().min(2).max(160),
  nameBn: z.string().trim().min(1).max(160),
  slug: z.string().trim().max(180).nullish(),
  sku: z.string().trim().max(60).nullish(),
  shortDescEn: z.string().trim().max(400).nullish(),
  shortDescBn: z.string().trim().max(400).nullish(),
  descEn: z.string().trim().max(8000).nullish(),
  descBn: z.string().trim().max(8000).nullish(),
  materialEn: z.string().trim().max(400).nullish(),
  materialBn: z.string().trim().max(400).nullish(),
  specsEn: z.array(z.object({ label: z.string().max(80), value: z.string().max(160) })).max(20).optional(),
  specsBn: z.array(z.object({ label: z.string().max(80), value: z.string().max(160) })).max(20).optional(),
  price: z.number().min(0),
  salePrice: z.number().min(0).nullable().optional(),
  categoryId: z.string().min(1),
  collectionId: z.string().nullable().optional(),
  images: z
    .array(
      z.object({
        url: z.string().min(1).max(1000),
        altEn: z.string().max(200).nullish(),
        altBn: z.string().max(200).nullish(),
      })
    )
    .max(12),
  variants: z
    .array(
      z.object({
        size: z.string().trim().min(1).max(24),
        color: z.string().trim().min(1).max(48),
        colorHex: z.string().max(16).nullish(),
        stock: z.number().int().min(0).max(100000),
      })
    )
    .max(60),
  featured: z.boolean().default(false),
  isNew: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isLimited: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const adminProductPatchSchema = adminProductSchema.partial();

export const adminCategorySchema = z.object({
  nameEn: z.string().trim().min(1).max(80),
  nameBn: z.string().trim().min(1).max(80),
  slug: z.string().trim().max(100).nullish(),
  descriptionEn: z.string().max(400).nullish(),
  descriptionBn: z.string().max(400).nullish(),
  image: z.string().max(1000).nullish(),
  parentId: z.string().nullable().optional(),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export const adminCollectionSchema = z.object({
  nameEn: z.string().trim().min(1).max(120),
  nameBn: z.string().trim().min(1).max(120),
  slug: z.string().trim().max(140).nullish(),
  subtitleEn: z.string().max(200).nullish(),
  subtitleBn: z.string().max(200).nullish(),
  descriptionEn: z.string().max(2000).nullish(),
  descriptionBn: z.string().max(2000).nullish(),
  coverImage: z.string().max(1000).nullish(),
  year: z.string().max(12).nullish(),
  season: z.string().max(60).nullish(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const adminCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[A-Z0-9_-]{3,24}$/i, "Code must be 3-24 letters/digits")
    .transform((s) => s.toUpperCase()),
  type: z.enum(["PERCENT", "FIXED"]),
  value: z.number().min(0).max(100000),
  minOrder: z.number().min(0).default(0),
  maxUses: z.number().int().min(0).max(1000000).default(0),
  startsAt: z.string().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
});

export const adminOrderPatchSchema = z.object({
  status: z
    .enum(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"])
    .optional(),
  paymentStatus: z
    .enum(["PENDING", "AWAITING_VERIFICATION", "PAID", "FAILED", "REFUNDED"])
    .optional(),
  trackingNote: z.string().max(300).optional(),
  cancelReason: z.string().max(300).optional(),
});

export const adminReviewPatchSchema = z.object({
  isApproved: z.boolean(),
});

export const adminReturnPatchSchema = z.object({
  status: z.enum(["REQUESTED", "APPROVED", "REJECTED", "COMPLETED"]),
  adminNote: z.string().max(500).nullish(),
  refundAmount: z.number().min(0).nullable().optional(),
});

export const adminCustomerPatchSchema = z.object({
  status: z.enum(["ACTIVE", "BLOCKED"]),
});

export const settingsPutSchema = z.object({
  settings: z.record(z.string(), z.unknown()),
});

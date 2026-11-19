// ─────────────────────────────────────────────────────────────
// LUXEVA — Shared DTO contracts (client ↔ API)
// Every API route and view must conform to these types.
// Dates are serialized as ISO strings over the wire.
// ─────────────────────────────────────────────────────────────

export type Lang = "en" | "bn";

export interface Bilingual {
  en: string;
  bn: string;
}

export interface CategoryDTO {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  descriptionEn: string | null;
  descriptionBn: string | null;
  image: string | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  children?: CategoryDTO[];
  productCount?: number;
}

export interface CollectionDTO {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  subtitleEn: string | null;
  subtitleBn: string | null;
  descriptionEn: string | null;
  descriptionBn: string | null;
  coverImage: string | null;
  year: string | null;
  season: string | null;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  productCount?: number;
}

export interface VariantDTO {
  id: string;
  size: string;
  color: string;
  colorHex: string | null;
  stock: number;
  sku: string | null;
  priceDelta: number;
}

export interface SpecItem {
  label: string;
  value: string;
}

export interface ProductDTO {
  id: string;
  slug: string;
  sku: string;
  nameEn: string;
  nameBn: string;
  shortDescEn: string | null;
  shortDescBn: string | null;
  descEn: string | null;
  descBn: string | null;
  materialEn: string | null;
  materialBn: string | null;
  specsEn: SpecItem[] | null;
  specsBn: SpecItem[] | null;
  price: number;
  salePrice: number | null;
  categoryId: string;
  category?: Pick<CategoryDTO, "id" | "slug" | "nameEn" | "nameBn">;
  collectionId: string | null;
  collection?: Pick<CollectionDTO, "id" | "slug" | "nameEn" | "nameBn"> | null;
  images: { id: string; url: string; altEn: string | null; altBn: string | null; sort: number }[];
  variants: VariantDTO[];
  featured: boolean;
  isNew: boolean;
  isBestSeller: boolean;
  isLimited: boolean;
  isActive: boolean;
  ratingAvg: number;
  ratingCount: number;
  soldCount: number;
  createdAt: string;
}

export interface ProductListResult {
  products: ProductDTO[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export interface CartLineDTO {
  id: string;
  productId: string;
  qty: number;
  size: string;
  color: string;
  unitPrice: number;
  lineTotal: number;
  product: {
    id: string;
    slug: string;
    nameEn: string;
    nameBn: string;
    images: { url: string }[];
  };
}

export interface CartDTO {
  id: string;
  items: CartLineDTO[];
  count: number;
  subtotal: number;
}

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentStatus =
  | "PENDING"
  | "AWAITING_VERIFICATION"
  | "PAID"
  | "FAILED"
  | "REFUNDED";

export type PaymentMethod = "COD" | "ONLINE_BKASH" | "ONLINE_SSLCOMMERZ" | "BANK_TRANSFER";

export interface OrderItemDTO {
  id: string;
  productId: string | null;
  nameEn: string;
  nameBn: string;
  image: string | null;
  size: string;
  color: string;
  price: number;
  qty: number;
}

export interface PaymentDTO {
  id: string;
  method: string;
  provider: string | null;
  status: string;
  amount: number;
  transactionId: string | null;
  senderNumber: string | null;
  verifiedAt: string | null;
  notes: string | null;
  createdAt: string;
}

export interface ReturnRequestDTO {
  id: string;
  orderId: string;
  reason: string;
  details: string | null;
  status: "REQUESTED" | "APPROVED" | "REJECTED" | "COMPLETED";
  refundAmount: number | null;
  adminNote: string | null;
  createdAt: string;
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  customerId: string | null;
  email: string;
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  postalCode: string | null;
  notes: string | null;
  subtotal: number;
  discount: number;
  shippingCost: number;
  tax: number;
  total: number;
  currency: string;
  couponCode: string | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  shippingMethod: string;
  trackingNote: string | null;
  paidAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  items: OrderItemDTO[];
  payments?: PaymentDTO[];
  returns?: ReturnRequestDTO[];
}

export interface PublicCustomerDTO {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  status: string;
  createdAt: string;
  orderCount?: number;
  totalSpent?: number;
  addresses?: {
    id: string;
    label: string | null;
    fullName: string;
    phone: string;
    addressLine: string;
    city: string;
    postalCode: string | null;
    isDefault: boolean;
  }[];
}

export interface ReviewDTO {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string;
  isApproved: boolean;
  createdAt: string;
  product?: { slug: string; nameEn: string; nameBn: string };
}

// ─── Admin-only DTOs ───

export interface AdminStatsDTO {
  totalSales: number;
  todayRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  totalCustomers: number;
  totalProducts: number;
  lowStockCount: number;
  lowStock: { id: string; slug: string; nameEn: string; nameBn: string; stock: number; images: { url: string }[] }[];
  bestSellers: { id: string; slug: string; nameEn: string; nameBn: string; soldCount: number; price: number; images: { url: string }[] }[];
  recentOrders: OrderDTO[];
  revenueByDay: { date: string; revenue: number; orders: number }[];
  ordersByStatus: { status: string; count: number }[];
  pendingReviews: number;
  openReturns: number;
  unreadMessages: number;
  subscribers: number;
}

export interface AdminProductQuery {
  q?: string;
  categoryId?: string;
  status?: "all" | "active" | "inactive";
  page?: number;
  pageSize?: number;
}

export interface CouponDTO {
  id: string;
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  minOrder: number;
  maxUses: number;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ActivityLogDTO {
  id: string;
  actorType: string;
  actorName: string | null;
  action: string;
  entity: string | null;
  entityId: string | null;
  meta: string | null;
  createdAt: string;
}

export interface ContactMessageDTO {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

// ─── CMS Settings (stored in WebsiteSettings, JSON values) ───

export interface HeroSlide {
  image: string;
  mobileImage?: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  ctaEn: string;
  ctaBn: string;
  link: string;
}

export interface LookbookItem {
  image: string;
  titleEn: string;
  titleBn: string;
  tagEn: string;
  tagBn: string;
}

export interface CampaignItem {
  slug: string;
  image: string;
  titleEn: string;
  titleBn: string;
  descEn: string;
  descBn: string;
  year: string;
}

export interface FAQItem {
  qEn: string;
  qBn: string;
  aEn: string;
  aBn: string;
}

export interface PolicyContent {
  bodyEn: string;
  bodyBn: string;
}

export interface AboutContent {
  heroImage: string;
  image2: string;
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  values: { titleEn: string; titleBn: string; descEn: string; descBn: string }[];
}

export interface SiteSettings {
  "site.announcement": { enabled: boolean; text: Bilingual };
  "site.tagline": Bilingual;
  "hero.slides": HeroSlide[];
  "home.sectionHead": { newSeason: Bilingual; newSeasonSub: Bilingual };
  "home.newSeason": { image: string; collectionSlug: string };
  "home.menBanner": { image: string; titleEn: string; titleBn: string; subEn: string; subBn: string; link: string };
  "home.womenBanner": { image: string; titleEn: string; titleBn: string; subEn: string; subBn: string; link: string };
  "home.limited": { image: string; titleEn: string; titleBn: string; subtitleEn: string; subtitleBn: string; link: string };
  "home.story": { titleEn: string; titleBn: string; bodyEn: string; bodyBn: string; image: string };
  "lookbook.items": LookbookItem[];
  "campaigns.items": CampaignItem[];
  "about.content": AboutContent;
  "contact.info": {
    addressEn: string;
    addressBn: string;
    phone: string;
    email: string;
    hoursEn: string;
    hoursBn: string;
  };
  "footer.about": Bilingual;
  "social.links": { instagram?: string; facebook?: string; x?: string; youtube?: string; pinterest?: string; whatsapp?: string };
  "seo.meta": { titleEn: string; titleBn: string; descriptionEn: string; descriptionBn: string };
  "shop.shipping": { standard: number; express: number; freeThreshold: number; noteEn: string; noteBn: string };
  "shop.tax": { rate: number };
  "payment.config": {
    codEnabled: boolean;
    onlineEnabled: boolean;
    bkashNumber: string;
    bankInfo: string;
    instructionsEn: string;
    instructionsBn: string;
  };
  "newsletter.block": { titleEn: string; titleBn: string; bodyEn: string; bodyBn: string };
  "faq.items": FAQItem[];
  "policies.privacy": PolicyContent;
  "policies.terms": PolicyContent;
  "policies.returns": PolicyContent;
}

// API envelope
export interface ApiError {
  error: string;
}

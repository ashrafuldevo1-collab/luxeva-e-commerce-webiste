// ─────────────────────────────────────────────────────────────
// LUXEVA — Server auth: sessions, cookies, password hashing
// ─────────────────────────────────────────────────────────────
import { createHash, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";

const SESSION_DAYS = 14;
export const CUSTOMER_COOKIE = "luxeva_session";
export const ADMIN_COOKIE = "luxeva_admin";
export const CART_COOKIE = "luxeva_cart";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}

export async function verifyPassword(pw: string, hash: string | null) {
  if (!hash) return false;
  return bcrypt.compare(pw, hash);
}

// ── Session create/read ───

export async function createSession(
  userType: "ADMIN" | "CUSTOMER",
  userId: string,
  secure: boolean
): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  await db.session.create({
    data: {
      token: hashToken(token),
      userType,
      adminId: userType === "ADMIN" ? userId : null,
      customerId: userType === "CUSTOMER" ? userId : null,
      expiresAt,
    },
  });
  const jar = await cookies();
  jar.set(userType === "ADMIN" ? ADMIN_COOKIE : CUSTOMER_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
  return token;
}

export async function getSessionUser(userType: "ADMIN" | "CUSTOMER") {
  const jar = await cookies();
  const token = jar.get(userType === "ADMIN" ? ADMIN_COOKIE : CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { token: hashToken(token) },
    include: { admin: true, customer: true },
  });
  if (!session || session.userType !== userType) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await db.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }
  return userType === "ADMIN" ? session.admin : session.customer;
}

export async function destroySession(userType: "ADMIN" | "CUSTOMER") {
  const jar = await cookies();
  const cookieName = userType === "ADMIN" ? ADMIN_COOKIE : CUSTOMER_COOKIE;
  const token = jar.get(cookieName)?.value;
  if (token) {
    await db.session.deleteMany({ where: { token: hashToken(token) } });
  }
  jar.set(cookieName, "", { httpOnly: true, path: "/", maxAge: 0 });
}

// ── Cart cookie (opaque random id, not hashed — it is not a secret) ───

export async function getOrCreateCartToken(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(CART_COOKIE)?.value;
  if (existing) return existing;
  const token = randomBytes(18).toString("base64url");
  jar.set(CART_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return token;
}

// ── Admin guard for route handlers ───

export async function requireAdmin(): Promise<
  { ok: true; admin: { id: string; name: string; email: string; role: string } } | { ok: false; status: number; error: string }
> {
  const session = await getSessionUser("ADMIN");
  if (!session) return { ok: false, status: 401, error: "Unauthorized" };
  if (!("isActive" in session)) return { ok: false, status: 401, error: "Unauthorized" };
  const admin = session as { id: string; name: string; email: string; role: string; isActive: boolean };
  if (!admin.isActive) return { ok: false, status: 403, error: "Account disabled" };
  return { ok: true, admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role } };
}

// ── Same-origin (CSRF) check for mutating requests ───

export function sameOrigin(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD") return true;
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients (curl) — still cookie-protected
  try {
    const originHost = new URL(origin).host;
    const host = req.headers.get("host");
    return !host || originHost === host;
  } catch {
    return false;
  }
}

export function safeCompare(a: string, b: string): boolean {
  const ha = Buffer.from(createHash("sha256").update(a).digest("hex"));
  const hb = Buffer.from(createHash("sha256").update(b).digest("hex"));
  return timingSafeEqual(ha, hb);
}

// ─────────────────────────────────────────────────────────────
// POST /api/admin/upload — image upload (multipart, magic-byte check)
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { requireAdmin, sameOrigin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const MAX_SIZE = 6 * 1024 * 1024; // 6MB

function detectImageType(b: Buffer): string | null {
  if (b.length < 12) return null;
  // JPEG: FF D8 FF
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  // PNG: 89 50 4E 47
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  // WEBP: RIFF....WEBP
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "webp";
  // GIF: GIF8
  if (b.toString("ascii", 0, 4) === "GIF8") return "gif";
  // AVIF: bytes 4-8 "ftyp", bytes 8-12 "avif"
  if (b.toString("ascii", 4, 8) === "ftyp" && b.toString("ascii", 8, 12) === "avif") return "avif";
  return null;
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "Empty file" }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "File too large (max 6MB)" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = detectImageType(buffer);
  if (!ext) {
    return NextResponse.json(
      { error: "Unsupported file type (allowed: jpg, png, webp, gif, avif)" },
      { status: 400 }
    );
  }

  const name = `${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`;
  const uploadsDir = path.resolve(process.cwd(), "uploads");
  await mkdir(uploadsDir, { recursive: true });
  await writeFile(path.join(uploadsDir, name), buffer);

  return NextResponse.json({ url: `/api/media/${name}` }, { status: 201 });
}

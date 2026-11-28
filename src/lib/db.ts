import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

/**
 * Serverless bootstrap (Vercel).
 *
 * When DATABASE_URL points into the ephemeral /tmp directory (the only
 * writable location on Vercel) and the file does not exist yet — i.e. a
 * cold start — the seeded SQLite database bundled with the deployment
 * (`db/custom.db`) is copied there. All API routes of a Next.js App
 * Router deployment share one serverless function, so cart, checkout,
 * orders and the admin dashboard stay consistent within an instance.
 *
 * If DATABASE_URL is not set at all in production, the same /tmp path is
 * used as a zero-config default, so importing the repository into Vercel
 * works without any environment variables.
 *
 * In normal environments (local dev, VPS) DATABASE_URL points elsewhere
 * and this function is a no-op. For durable production persistence,
 * switch the datasource to PostgreSQL (see docs/DEPLOYMENT.md).
 */
function ensureDatabaseFile(): void {
  if (!process.env.DATABASE_URL && process.env.NODE_ENV === 'production') {
    process.env.DATABASE_URL = 'file:/tmp/luxeva.db'
  }

  const url = process.env.DATABASE_URL ?? ''
  if (!url.startsWith('file:')) return

  const target = url.slice('file:'.length).trim()
  if (!target.startsWith('/tmp/')) return
  if (fs.existsSync(target)) return

  const bundled = path.join(process.cwd(), 'db', 'custom.db')
  if (!fs.existsSync(bundled)) return

  try {
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.copyFileSync(bundled, target)
  } catch {
    // Prisma will surface a clearer error if the copy failed
  }
}

ensureDatabaseFile()

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query'] : [],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db

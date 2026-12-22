import 'server-only'
import { cookies } from 'next/headers'
import { SignJWT, jwtVerify } from 'jose'
import bcrypt from 'bcryptjs'
import { queryOne } from '@/lib/db'

const COOKIE_NAME = 'mzz_session'
const SESSION_MAX_AGE = 60 * 60 * 24 * 30 // 30 日

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 16) {
    // 生產環境必須設定 SESSION_SECRET；這裡給一個開發用 fallback，避免 build 期報錯
    return new TextEncoder().encode('maozhuanzhuan-dev-only-secret-change-me')
  }
  return new TextEncoder().encode(secret)
}

export type SessionPayload = { sub: string; email: string }

export type AuthUser = {
  id: string
  email: string
  display_name: string
  avatar_url: string | null
  is_verified: number
  rating_avg: number | string
  rating_count: number
  whatsapp: string | null
  wechat_id: string | null
  district: string | null
  bio: string | null
  created_at: string
}

/** 讀取並驗證 session cookie。只讀，不改cookie，可在 Server Component 使用。 */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secretKey())
    if (typeof payload.sub !== 'string') return null
    return { sub: payload.sub, email: String(payload.email || '') }
  } catch {
    return null
  }
}

/** 取得目前登入用戶（查 DB 確認仍存在）。Server Component / Action 皆可用。 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await getSession()
  if (!session) return null
  const user = await queryOne<AuthUser & Record<string, unknown>>(
    `SELECT id, email, display_name, avatar_url, is_verified, rating_avg, rating_count,
            whatsapp, wechat_id, district, bio, created_at
     FROM profiles WHERE id = ? LIMIT 1`,
    [session.sub]
  )
  return user ?? null
}

/** 登入/註冊成功後寫入 session cookie。必須在 Server Action 或 Route Handler 呼叫。 */
export async function setSession(userId: string, email: string): Promise<void> {
  const token = await new SignJWT({ email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey())
  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  })
}

/** 登出：清除 session cookie。必須在 Server Action / Route Handler 呼叫。 */
export async function clearSession(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(COOKIE_NAME)
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10)
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash)
}

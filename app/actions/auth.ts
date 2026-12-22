'use server'

import { redirect } from 'next/navigation'
import { query, queryOne, execute, newId } from '@/lib/db'
import { setSession, clearSession, hashPassword, verifyPassword, getCurrentUser } from '@/lib/auth'
import { sendWelcomeMail } from '@/lib/mail'

export type AuthResult = { ok: boolean; error?: string }

type ProfileRow = { id: string; email: string; password_hash: string; display_name: string }

/** 註冊：建立帳號並直接登入 */
export async function signUp(input: {
  email: string
  password: string
  display_name: string
}): Promise<AuthResult> {
  const email = (input.email || '').trim().toLowerCase()
  const displayName = (input.display_name || '').trim()
  const password = input.password || ''

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: '電郵地址不正確' }
  if (password.length < 6) return { ok: false, error: '密碼至少 6 位' }
  if (displayName.length < 1 || displayName.length > 40) return { ok: false, error: '顯示名稱要 1 至 40 字' }

  const exists = await queryOne('SELECT id FROM profiles WHERE email = ? LIMIT 1', [email])
  if (exists) return { ok: false, error: '呢個電郵已經註冊過，請直接登入' }

  const id = newId()
  const hash = await hashPassword(password)
  try {
    await execute(
      `INSERT INTO profiles (id, email, password_hash, display_name) VALUES (?, ?, ?, ?)`,
      [id, email, hash, displayName]
    )
  } catch {
    return { ok: false, error: '註冊失敗，請稍後再試' }
  }

  await setSession(id, email)
  // 歡迎信不阻斷註冊（未設 SMTP 或寄送失敗都照樣登入）
  void sendWelcomeMail(email, displayName)
  return { ok: true }
}

/** 登入：驗證電郵 + 密碼 */
export async function signIn(input: { email: string; password: string }): Promise<AuthResult> {
  const email = (input.email || '').trim().toLowerCase()
  const password = input.password || ''
  if (!email || !password) return { ok: false, error: '請填寫電郵同密碼' }

  const row = await queryOne<ProfileRow & Record<string, unknown>>(
    'SELECT id, email, password_hash, display_name FROM profiles WHERE email = ? LIMIT 1',
    [email]
  )
  if (!row) return { ok: false, error: '電郵或密碼不正確' }

  const ok = await verifyPassword(password, row.password_hash)
  if (!ok) return { ok: false, error: '電郵或密碼不正確' }

  await setSession(row.id, row.email)
  return { ok: true }
}

/** 登出 */
export async function signOut(): Promise<void> {
  await clearSession()
  redirect('/')
}

/** 設定／更改密碼（已登入） */
export async function updatePassword(newPassword: string): Promise<AuthResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: '請先登入' }
  if ((newPassword || '').length < 6) return { ok: false, error: '密碼至少 6 位' }
  const hash = await hashPassword(newPassword)
  await execute('UPDATE profiles SET password_hash = ?, updated_at = NOW(3) WHERE id = ?', [hash, user.id])
  return { ok: true }
}

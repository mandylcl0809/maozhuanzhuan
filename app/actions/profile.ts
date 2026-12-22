'use server'

import { revalidatePath } from 'next/cache'
import { execute } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export type ProfileResult = { ok: boolean; error?: string; message?: string }

// 更新自己嘅公開資料（whatsapp 用作刊登時嘅預設聯絡號碼）
export async function updateProfile(input: {
  display_name: string
  whatsapp: string
  wechat_id: string
  district: string
  bio: string
  avatar_url?: string | null
}): Promise<ProfileResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: '請先登入' }

  const display_name = (input.display_name || '').trim()
  if (display_name.length < 1 || display_name.length > 40)
    return { ok: false, error: '顯示名稱要喺 1 至 40 字之間' }

  const phone = (input.whatsapp || '').replace(/\D/g, '')
  if (phone && !/^\d{8}$/.test(phone))
    return { ok: false, error: 'WhatsApp 號碼要係 8 位數字' }

  const wechat = (input.wechat_id || '').trim()
  if (wechat && (wechat.length < 4 || wechat.length > 60))
    return { ok: false, error: 'WeChat ID 要 4 至 60 字' }

  const avatar = (input.avatar_url || '').trim()
  // 接受本機 /uploads/ 路徑或 http(s) 網址
  if (avatar && !/^(\/uploads\/|https?:\/\/)/.test(avatar))
    return { ok: false, error: '頭像網址不正確' }

  const district = (input.district || '').trim() || null
  const bio = (input.bio || '').trim().slice(0, 200) || null

  try {
    await execute(
      `UPDATE profiles SET display_name = ?, whatsapp = ?, wechat_id = ?,
        district = ?, bio = ?, avatar_url = ?, updated_at = NOW(3) WHERE id = ?`,
      [display_name, phone || null, wechat || null, district, bio, avatar || null, user.id]
    )
  } catch (err) {
    console.error('[updateProfile] 失敗:', err)
    return { ok: false, error: '更新失敗，請稍後再試' }
  }

  revalidatePath(`/users/${user.id}`)
  revalidatePath('/post')
  revalidatePath('/mine')
  return { ok: true, message: '個人資料已更新，刊登時會自動使用新號碼' }
}

// 舉報刊登（取代 ReportButton 裡的 client-side insert）
export async function reportListing(input: {
  listingId: string
  reason: string
  detail: string
}): Promise<ProfileResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: '請先登入' }
  try {
    await execute(
      `INSERT INTO reports (id, reporter_id, listing_id, reason, detail) VALUES (?, ?, ?, ?, ?)`,
      [crypto.randomUUID(), user.id, input.listingId, input.reason, input.detail || null]
    )
    return { ok: true, message: '已收到舉報' }
  } catch (err) {
    console.error('[reportListing] 失敗:', err)
    return { ok: false, error: '舉報失敗，請稍後再試' }
  }
}

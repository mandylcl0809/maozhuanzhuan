'use server'

import { revalidatePath } from 'next/cache'
import { execute, newId } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { needsReview } from '@/lib/moderation'
import type { PetType, Condition, Category } from '@/lib/types'

export type ListingInput = {
  title: string
  description: string
  price: number
  pet_type: PetType
  category: Category
  condition: Condition
  district: string
  images: string[]
  whatsapp: string | null
  wechat_id: string | null
}

export type CreateResult = {
  ok: boolean
  id?: string
  status?: string
  message?: string
  error?: string
}

export async function createListing(input: ListingInput): Promise<CreateResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: '請先登入' }

  const title = (input.title || '').trim()
  if (title.length < 3 || title.length > 80)
    return { ok: false, error: '標題長度要 3–80 字' }
  const phone = (input.whatsapp || '').replace(/\D/g, '')
  const wechat = (input.wechat_id || '').trim()
  if (!phone && !wechat)
    return { ok: false, error: '請填寫 WhatsApp 號碼或 WeChat ID（最少一個）' }
  if (phone && !/^\d{8}$/.test(phone))
    return { ok: false, error: 'WhatsApp 號碼要 8 位純數字' }
  if (wechat && (wechat.length < 4 || wechat.length > 60))
    return { ok: false, error: 'WeChat ID 要 4 至 60 字' }
  if (!Number.isInteger(input.price) || input.price < 0)
    return { ok: false, error: '價格不正確' }
  if (!['dog', 'cat', 'small'].includes(input.pet_type))
    return { ok: false, error: '適用毛孩不正確' }
  if (!['new', 'like_new', 'good'].includes(input.condition))
    return { ok: false, error: '物品狀況不正確' }
  if (!['用品', '食品', '玩具', '出行', '家居'].includes(input.category))
    return { ok: false, error: '分類不正確' }

  const pending = needsReview(title, input.description || '')
  const status = pending ? 'pending' : 'active'
  const id = newId()

  try {
    await execute(
      `INSERT INTO listings
        (id, seller_id, title, description, price, pet_type, category, condition,
         district, images, whatsapp, wechat_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, user.id, title,
        (input.description || '').trim() || null,
        input.price, input.pet_type, input.category, input.condition,
        input.district, JSON.stringify(input.images || []),
        phone || null, wechat || null, status,
      ]
    )
  } catch (err) {
    console.error('[createListing] 失敗:', err)
    return { ok: false, error: '刊登失敗，請稍後再試' }
  }

  revalidatePath('/')
  return {
    ok: true,
    id,
    status,
    message: pending ? '已提交，待管理員審核後上架' : '刊登成功',
  }
}

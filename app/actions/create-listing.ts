'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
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
  whatsapp: string
}

export type CreateResult = {
  ok: boolean
  id?: string
  status?: string
  message?: string
  error?: string
}

export async function createListing(input: ListingInput): Promise<CreateResult> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: '請先登入' }

  const title = (input.title || '').trim()
  if (title.length < 3 || title.length > 80)
    return { ok: false, error: '標題長度要 3–80 字' }
  if (!/^\d{8}$/.test(input.whatsapp || ''))
    return { ok: false, error: 'WhatsApp 號碼要 8 位純數字' }
  if (!Number.isInteger(input.price) || input.price < 0)
    return { ok: false, error: '價格不正確' }
  if (!['dog', 'cat', 'small'].includes(input.pet_type))
    return { ok: false, error: '適用毛孩不正確' }
  if (!['new', 'like_new', 'good'].includes(input.condition))
    return { ok: false, error: '物品狀況不正確' }
  if (!['用品', '食品', '玩具', '出行', '家居'].includes(input.category))
    return { ok: false, error: '分類不正確' }

  const pending = needsReview(title, input.description || '')

  const { data, error } = await supabase
    .from('listings')
    .insert({
      seller_id: user.id,
      title,
      description: (input.description || '').trim() || null,
      price: input.price,
      pet_type: input.pet_type,
      category: input.category,
      condition: input.condition,
      district: input.district,
      images: input.images || [],
      whatsapp: input.whatsapp,
      status: pending ? 'pending' : 'active'
    })
    .select('id, status')
    .single()

  if (error) return { ok: false, error: error.message }

  revalidatePath('/')
  return {
    ok: true,
    id: data.id,
    status: data.status,
    message: pending ? '已提交，待管理員審核後上架' : '刊登成功'
  }
}

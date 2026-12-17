'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type DealResult = { ok: boolean; error?: string; message?: string }

// 標記刊登為已成交（只限卖家本人，RLS + 显式 double check）
export async function markSold(listingId: string): Promise<DealResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: '請先登入' }

  // 只改自己的刊登；status 必須係 active
  const { data, error } = await supabase
    .from('listings')
    .update({ status: 'sold' })
    .eq('id', listingId)
    .eq('seller_id', user.id)
    .eq('status', 'active')
    .select('id')
    .maybeSingle()

  if (error) return { ok: false, error: error.message }
  if (!data) return { ok: false, error: '刊登唔存在、唔係你嘅，或者已經處理過' }

  revalidatePath('/')
  revalidatePath('/mine')
  revalidatePath(`/listings/${listingId}`)
  return { ok: true, message: '已標記為成交，物品已由列表移除' }
}

// 評價卖家：买家喺已售刊登畀 1-5 星 + 留言
export async function createReview(input: {
  listingId: string
  rating: number
  comment: string
}): Promise<DealResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: '請先登入先可以評價' }

  const rating = Math.round(Number(input.rating))
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return { ok: false, error: '評分要喺 1 至 5 星之間' }
  const comment = (input.comment || '').trim().slice(0, 300)

  // 查出刊登：必須已售，且卖家唔係自己
  const { data: listing, error: lerr } = await supabase
    .from('listings')
    .select('seller_id, status')
    .eq('id', input.listingId)
    .single()
  if (lerr || !listing) return { ok: false, error: '搵唔到呢件物品' }
  if (listing.status !== 'sold') return { ok: false, error: '要成交後先可以評價' }
  if (listing.seller_id === user.id) return { ok: false, error: '唔可以評價自己嘅刊登' }

  // 插入評價：RLS 確保 reviewer_id = auth.uid()；DB unique 防止重複
  const { error } = await supabase
    .from('reviews')
    .insert({
      listing_id: input.listingId,
      reviewer_id: user.id,
      reviewee_id: listing.seller_id,
      rating,
      comment: comment || null,
    })

  if (error) {
    // 23505 = unique 衝突（同一人同一刊登已評過）
    if (error.code === '23505') return { ok: false, error: '你已經評價過呢件物品' }
    return { ok: false, error: error.message }
  }

  revalidatePath(`/listings/${input.listingId}`)
  return { ok: true, message: '多謝評價！評分已更新' }
}

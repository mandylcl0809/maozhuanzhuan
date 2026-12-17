'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type DealResult = { ok: boolean; error?: string; message?: string }
export type UserHit = { id: string; display_name: string; district: string | null }

// 搜尋平台用戶（畀卖家揀买家）。按 display_name 模糊比對，排除自己。
export async function searchUsers(keyword: string): Promise<{ ok: boolean; users?: UserHit[]; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: '請先登入' }

  const kw = (keyword || '').trim().replace(/[%,()]/g, ' ')
  if (kw.length < 1) return { ok: true, users: [] }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, district')
    .ilike('display_name', `%${kw}%`)
    .neq('id', user.id)
    .limit(10)

  if (error) return { ok: false, error: error.message }
  return { ok: true, users: (data || []) as UserHit[] }
}

// 標記刊登為已成交，可選綁定买家（buyerId），並可同時由卖家評價买家（一次過完成）
export async function markSold(
  listingId: string,
  buyerId?: string | null,
  review?: { rating: number; comment: string } | null
): Promise<DealResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: '請先登入' }

  // buyerId 如提供，必須係另一個真實用戶
  let buyer: string | null = null
  if (buyerId) {
    if (buyerId === user.id) return { ok: false, error: '买家唔可以係自己' }
    const { data: p } = await supabase
      .from('profiles').select('id').eq('id', buyerId).maybeSingle()
    if (!p) return { ok: false, error: '搵唔到該买家，請重新搜尋' }
    buyer = buyerId
  }

  // 先驗證評價輸入，避免成交咗但評價資料出錯
  let rating: number | null = null
  let comment: string | null = null
  if (review) {
    const r = Math.round(Number(review.rating))
    if (!Number.isInteger(r) || r < 1 || r > 5)
      return { ok: false, error: '評分要喺 1 至 5 星之間' }
    rating = r
    comment = (review.comment || '').trim().slice(0, 300) || null
  }

  const { data, error } = await supabase
    .from('listings')
    .update({ status: 'sold', buyer_id: buyer })
    .eq('id', listingId)
    .eq('seller_id', user.id)
    .eq('status', 'active')
    .select('id')
    .maybeSingle()

  if (error) return { ok: false, error: error.message }
  if (!data) return { ok: false, error: '刊登唔存在、唔係你嘅，或者已經處理過' }

  // 成交成功後，同一按下寫入「卖家 → 买家」評價
  let reviewNote = ''
  if (review && buyer && rating !== null) {
    const { error: revErr } = await supabase
      .from('reviews')
      .insert({
        listing_id: listingId,
        reviewer_id: user.id,
        reviewee_id: buyer,
        rating,
        comment,
        direction: 'seller_to_buyer',
      })
    if (revErr) {
      reviewNote = revErr.code === '23505'
        ? '（你已經評價過呢位买家）'
        : '（評價提交失敗，可稍後喺物品詳情頁再評）'
    } else {
      reviewNote = '，並已同時評價买家'
    }
  }

  revalidatePath('/')
  revalidatePath('/mine')
  revalidatePath(`/listings/${listingId}`)
  return {
    ok: true,
    message: buyer
      ? `已標記成交並綁定买家，雙方現在可以互相評價${reviewNote}`
      : '已標記為成交，物品已由列表移除'
  }
}

// 評價交易對手：dir 決定係买家評卖家，定係卖家評买家
export async function createReview(input: {
  listingId: string
  rating: number
  comment: string
  direction: 'buyer_to_seller' | 'seller_to_buyer'
}): Promise<DealResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: '請先登入先可以評價' }

  const rating = Math.round(Number(input.rating))
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return { ok: false, error: '評分要喺 1 至 5 星之間' }
  const comment = (input.comment || '').trim().slice(0, 300)

  const { data: listing, error: lerr } = await supabase
    .from('listings')
    .select('seller_id, buyer_id, status')
    .eq('id', input.listingId)
    .single()
  if (lerr || !listing) return { ok: false, error: '搵唔到呢件物品' }
  if (listing.status !== 'sold') return { ok: false, error: '要成交後先可以評價' }

  // 驗證身份 + 決定被評價者
  let reviewee: string
  if (input.direction === 'buyer_to_seller') {
    // 买家評卖家：登入者必須係綁定买家，卖家係被評者
    if (!listing.buyer_id) return { ok: false, error: '呢件交易未綁定买家，不能用此方式評價' }
    if (user.id !== listing.buyer_id) return { ok: false, error: '只有已綁定嘅买家先可以評價卖家' }
    reviewee = listing.seller_id
  } else if (input.direction === 'seller_to_buyer') {
    // 卖家評买家：登入者必須係卖家，且已綁定买家
    if (user.id !== listing.seller_id) return { ok: false, error: '只有卖家可以評價买家' }
    if (!listing.buyer_id) return { ok: false, error: '未綁定买家，請先喺我的刊登補上买家' }
    reviewee = listing.buyer_id
  } else {
    return { ok: false, error: '評價類型不正確' }
  }

  const { error } = await supabase
    .from('reviews')
    .insert({
      listing_id: input.listingId,
      reviewer_id: user.id,
      reviewee_id: reviewee,
      rating,
      comment: comment || null,
      direction: input.direction,
    })

  if (error) {
    if (error.code === '23505') return { ok: false, error: '你已經評價過呢件交易' }
    return { ok: false, error: error.message }
  }

  revalidatePath(`/listings/${input.listingId}`)
  return { ok: true, message: '多謝評價！評分已更新' }
}

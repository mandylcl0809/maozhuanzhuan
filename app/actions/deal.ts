'use server'

import { revalidatePath } from 'next/cache'
import { query, queryOne, execute, newId } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export type DealResult = { ok: boolean; error?: string; message?: string }
export type UserHit = { id: string; display_name: string; district: string | null }

function isDuplicateKeyError(err: unknown): boolean {
  const code = (err as { code?: string })?.code
  return code === 'ER_DUP_ENTRY' || code === '23505'
}

// 搜尋平台用戶（畀卖家揀买家）。按 display_name 模糊比對，排除自己。
export async function searchUsers(keyword: string): Promise<{ ok: boolean; users?: UserHit[]; error?: string }> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: '請先登入' }

  const kw = (keyword || '').trim().replace(/[%,()]/g, ' ')
  if (kw.length < 1) return { ok: true, users: [] }

  try {
    const rows = await query<UserHit & Record<string, unknown>>(
      `SELECT id, display_name, district FROM profiles
       WHERE display_name LIKE ? AND id <> ? LIMIT 10`,
      [`%${kw}%`, user.id]
    )
    return { ok: true, users: rows }
  } catch (err) {
    console.error('[searchUsers] 失敗:', err)
    return { ok: false, error: '搜尋失敗' }
  }
}

// 標記刊登為已成交，可選綁定买家（buyerId），並可同時由卖家評價买家（一次過完成）
export async function markSold(
  listingId: string,
  buyerId?: string | null,
  review?: { rating: number; comment: string } | null
): Promise<DealResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: '請先登入' }

  // buyerId 如提供，必須係另一個真實用戶
  let buyer: string | null = null
  if (buyerId) {
    if (buyerId === user.id) return { ok: false, error: '买家唔可以係自己' }
    const p = await queryOne('SELECT id FROM profiles WHERE id = ? LIMIT 1', [buyerId])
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

  try {
    const result = await execute(
      `UPDATE listings SET status = 'sold', buyer_id = ?, updated_at = NOW(3)
       WHERE id = ? AND seller_id = ? AND status = 'active'`,
      [buyer, listingId, user.id]
    )
    if (result.affectedRows === 0)
      return { ok: false, error: '刊登唔存在、唔係你嘅，或者已經處理過' }

    // 成交成功後，同一按下寫入「卖家 → 买家」評價
    let reviewNote = ''
    if (review && buyer && rating !== null) {
      try {
        await execute(
          `INSERT INTO reviews (id, listing_id, reviewer_id, reviewee_id, rating, comment, direction)
           VALUES (?, ?, ?, ?, ?, ?, 'seller_to_buyer')`,
          [newId(), listingId, user.id, buyer, rating, comment]
        )
        reviewNote = '，並已同時評價买家'
      } catch (err) {
        reviewNote = isDuplicateKeyError(err)
          ? '（你已經評價過呢位买家）'
          : '（評價提交失敗，可稍後喺物品詳情頁再評）'
      }
    }

    revalidatePath('/')
    revalidatePath('/mine')
    revalidatePath(`/listings/${listingId}`)
    return {
      ok: true,
      message: buyer
        ? `已標記成交並綁定买家，雙方現在可以互相評價${reviewNote}`
        : '已標記為成交，物品已由列表移除',
    }
  } catch (err) {
    console.error('[markSold] 失敗:', err)
    return { ok: false, error: '操作失敗，請稍後再試' }
  }
}

// 評價交易對手：dir 決定係买家評卖家，定係卖家評买家
export async function createReview(input: {
  listingId: string
  rating: number
  comment: string
  direction: 'buyer_to_seller' | 'seller_to_buyer'
}): Promise<DealResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: '請先登入先可以評價' }

  const rating = Math.round(Number(input.rating))
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return { ok: false, error: '評分要喺 1 至 5 星之間' }
  const comment = (input.comment || '').trim().slice(0, 300)

  const listing = await queryOne<{
    seller_id: string; buyer_id: string | null; status: string
  } & Record<string, unknown>>(
    'SELECT seller_id, buyer_id, status FROM listings WHERE id = ? LIMIT 1',
    [input.listingId]
  )
  if (!listing) return { ok: false, error: '搵唔到呢件物品' }
  if (listing.status !== 'sold') return { ok: false, error: '要成交後先可以評價' }

  // 驗證身份 + 決定被評價者
  let reviewee: string
  if (input.direction === 'buyer_to_seller') {
    if (!listing.buyer_id) return { ok: false, error: '呢件交易未綁定买家，不能用此方式評價' }
    if (user.id !== listing.buyer_id) return { ok: false, error: '只有已綁定嘅买家先可以評價卖家' }
    reviewee = listing.seller_id
  } else if (input.direction === 'seller_to_buyer') {
    if (user.id !== listing.seller_id) return { ok: false, error: '只有卖家可以評價买家' }
    if (!listing.buyer_id) return { ok: false, error: '未綁定买家，請先喺我的刊登補上买家' }
    reviewee = listing.buyer_id
  } else {
    return { ok: false, error: '評價類型不正確' }
  }

  try {
    await execute(
      `INSERT INTO reviews (id, listing_id, reviewer_id, reviewee_id, rating, comment, direction)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [newId(), input.listingId, user.id, reviewee, rating, comment || null, input.direction]
    )
  } catch (err) {
    if (isDuplicateKeyError(err)) return { ok: false, error: '你已經評價過呢件交易' }
    console.error('[createReview] 失敗:', err)
    return { ok: false, error: '評價失敗，請稍後再試' }
  }

  revalidatePath(`/listings/${input.listingId}`)
  return { ok: true, message: '多謝評價！評分已更新' }
}

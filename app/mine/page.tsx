import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getSellers, query } from "@/lib/db";
import MarkSoldButton from "@/components/MarkSoldButton";
import type { Listing } from "@/lib/types";
import { fmtPrice, fmtDate, CONDITION_LABEL, PET_LABEL } from "@/lib/types";

export const dynamic = 'force-dynamic'

const STATUS_LABEL: Record<string, string> = {
  active: '上架中', sold: '已成交', pending: '待審核', hidden: '已下架', removed: '已移除'
}

type ListingRow = Omit<Listing, 'images'> & { images: string | null }

export default async function MinePage() {
  const user = await getCurrentUser()

  if (!user) {
    return (
      <div className="container">
        <div className="empty">
          <div className="empty-emoji">🔒</div>
          <p>請先登入查看你嘅刊登。</p>
          <Link href="/login" className="btn" style={{ marginTop: 14 }}>去登入</Link>
        </div>
      </div>
    )
  }

  const rows = await query<ListingRow>(
    `SELECT * FROM listings WHERE seller_id = ? ORDER BY created_at DESC`,
    [user.id]
  )
  const listings: Listing[] = rows.map((r) => {
    let images: string[] | null = null
    try { const p = JSON.parse(r.images || 'null'); images = Array.isArray(p) ? p : null } catch { images = null }
    return { ...r, images }
  })
  const activeCount = listings.filter((l) => l.status === "active").length
  const soldCount = listings.filter((l) => l.status === "sold").length
  const buyerIds = listings.map((l) => l.buyer_id).filter((id): id is string => !!id)
  const buyerMap = await getSellers([...new Set(buyerIds)])

  const ids = listings.map((l) => l.id)
  let reviewedIds = new Set<string>()
  if (ids.length) {
    const ph = ids.map(() => '?').join(',')
    const myReviews = await query<{ listing_id: string } & Record<string, unknown>>(
      `SELECT listing_id FROM reviews WHERE reviewer_id = ? AND direction = 'seller_to_buyer'
       AND listing_id IN (${ph})`,
      [user.id, ...ids]
    )
    reviewedIds = new Set(myReviews.map((r) => r.listing_id))
  }

  return (
    <div className="container" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <section className="hero" style={{ paddingTop: 0 }}>
        <div className="hero-row">
          <div>
            <h1>我嘅刊登 🐾</h1>
            <p>共 {listings.length} 件 · {activeCount} 件上架中 · {soldCount} 件已成交</p>
          </div>
          <Link href="/post" className="btn btn-lg">＋ 刊登物品</Link>
        </div>
      </section>

      {listings.length === 0 ? (
        <div className="empty">
          <div className="empty-emoji">📦</div>
          <p>你仲未刊登任何物品。</p>
          <Link href="/post" className="btn" style={{ marginTop: 14 }}>刊登第一件</Link>
        </div>
      ) : (
        <div className="mine-list">
          {listings.map((l) => {
            const cover = l.images?.[0]
            return (
              <div className="mine-item" key={l.id}>
                <Link href={`/listings/${l.id}`} className="mine-thumb">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt={l.title} loading="lazy" />
                  ) : (
                    <span>{PET_LABEL[l.pet_type] === '狗' ? '🐶' : PET_LABEL[l.pet_type] === '貓' ? '🐱' : '🐹'}</span>
                  )}
                </Link>
                <div className="mine-body">
                  <div className="mine-top">
                    <Link href={`/listings/${l.id}`} className="mine-title">{l.title}</Link>
                    <span className={`status-tag ${l.status}`}>{STATUS_LABEL[l.status] || l.status}</span>
                  </div>
                  <div className="mine-price">{fmtPrice(l.price)}</div>
                  <div className="mine-meta">
                    {CONDITION_LABEL[l.condition]} · 📍 {l.district} · {fmtDate(l.created_at)}
                  </div>
                  {l.status === 'active' && <MarkSoldButton listingId={l.id} />}
                  {l.status === 'sold' && (
                    <div className="mine-hint">
                      ✅ 已完成交易
                      {l.buyer_id
                        ? ` · 🛒 买家：${buyerMap.get(l.buyer_id)?.display_name || '平台用戶'} · ${reviewedIds.has(l.id) ? '✅ 你已評價买家，等對方評價你' : '你可以評價买家'}`
                        : ' · 未綁定买家（只有买家可單向評價）'}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  );
}

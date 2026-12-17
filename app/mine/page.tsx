import Link from "next/link";
import { createClient, getSellers } from "@/lib/supabase/server";
import MarkSoldButton from "@/components/MarkSoldButton";
import type { Listing } from "@/lib/types";
import { fmtPrice, fmtDate, CONDITION_LABEL, PET_LABEL } from "@/lib/types";

export const dynamic = 'force-dynamic'

const STATUS_LABEL: Record<string, string> = {
  active: '上架中', sold: '已成交', pending: '待審核', hidden: '已下架', removed: '已移除'
}

export default async function MinePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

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

  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .eq("seller_id", user.id)
    .order("created_at", { ascending: false })

  const listings: Listing[] = data || []
  const activeCount = listings.filter((l) => l.status === "active").length
  const soldCount = listings.filter((l) => l.status === "sold").length
  const buyerIds = listings.map((l) => l.buyer_id).filter((id): id is string => !!id)
  const buyerMap = await getSellers([...new Set(buyerIds)])

  // 我已經評價過邊件交易（卖家 → 买家）
  const ids = listings.map((l) => l.id)
  const { data: myReviews } = ids.length
    ? await supabase.from("reviews").select("listing_id")
        .eq("reviewer_id", user.id).eq("direction", "seller_to_buyer").in("listing_id", ids)
    : { data: [] }
  const reviewedIds = new Set((myReviews || []).map((r) => r.listing_id as string))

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

      {error ? (
        <div className="empty"><div className="empty-emoji">⚠️</div><p>讀取失敗：{error.message}</p></div>
      ) : listings.length === 0 ? (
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

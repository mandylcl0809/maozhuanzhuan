import Link from "next/link";
import { createClient, getSellers } from "@/lib/supabase/server";
import type { Listing } from "@/lib/types";
import { PET_LABEL, CONDITION_LABEL, fmtPrice, fmtDate } from "@/lib/types";
import Gallery from "@/components/Gallery";
import ContactButtons from "@/components/ContactButtons";
import AvatarImage from "@/components/AvatarImage";
import ReportButton from "@/components/ReportButton";
import ReviewForm from "@/components/ReviewForm";

export const dynamic = 'force-dynamic'

type Review = {
  id: string
  reviewer_id: string
  reviewee_id: string
  rating: number
  comment: string | null
  direction: string
  created_at: string
}

export default async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data } = await supabase
    .from("listings")
    .select("*")
    .eq("id", id)
    .in("status", ["active", "sold"])
    .single()

  if (!data) {
    return (
      <div className="container">
        <div className="empty">
          <div className="empty-emoji">🐾</div>
          <p>呢件物品唔存在或者已经下架。</p>
          <Link href="/" className="btn" style={{ marginTop: 14 }}>返回列表</Link>
        </div>
      </div>
    )
  }

  const listing = data as Listing
  const isSold = listing.status === 'sold'
  const sellerMap = await getSellers([listing.seller_id])
  const seller = sellerMap.get(listing.seller_id)
  const images = listing.images || []

  // 目前用戶身份 + 評價状態
  const { data: { user } } = await supabase.auth.getUser()
  const isSeller = !!user && user.id === listing.seller_id
  const isBuyer = !!user && !!listing.buyer_id && user.id === listing.buyer_id

  const { data: reviewRows } = await supabase
    .from("reviews")
    .select("id, reviewer_id, reviewee_id, rating, comment, direction, created_at")
    .eq("listing_id", id)
    .order("created_at", { ascending: false })
  const reviews: Review[] = reviewRows || []
  const reviewerMap = await getSellers([...new Set(reviews.map((r) => r.reviewer_id))])
  const alreadyReviewed = !!user && reviews.some((r) => r.reviewer_id === user.id)

  // 买家可評卖家；卖家可評买家（需已綁定）
  const canReviewAsBuyer = isBuyer && !alreadyReviewed
  const canReviewAsSeller = isSeller && isSold && !!listing.buyer_id && !alreadyReviewed

  return (
    <div className="container detail">
      <div className="crumb"><Link href="/">瀏覽</Link> / {listing.category} / {listing.title}</div>
      <div className="detail-layout">
        <Gallery images={images} petType={listing.pet_type} title={listing.title} />

        <div className="detail-info">
          <h1>{listing.title}</h1>
          <div className="detail-price">{fmtPrice(listing.price)}</div>
          <div className="tag-row">
            <span className="tag">{PET_LABEL[listing.pet_type]}</span>
            <span className="tag">{listing.category}</span>
            <span className="tag gray">{CONDITION_LABEL[listing.condition]}</span>
            <span className="tag gray">📍 {listing.district}</span>
            {isSold && <span className="tag sold-tag">✓ 已成交</span>}
          </div>

          <div className="seller-card">
            <AvatarImage src={seller?.avatar_url} name={seller?.display_name || "毛"}
              className="avatar" />
            <div style={{ flex: 1 }}>
              <div className="seller-name">
                {seller?.display_name || "毛孩之家"}
                {seller?.is_verified && <span className="verified" title="已驗證"> ✓ 已驗證</span>}
                <Link href={`/users/${listing.seller_id}`} className="seller-name-link">資料</Link>
              </div>
              <div className="seller-sub">
                <span className="stars">★</span> {seller?.rating_avg?.toFixed(1) || "新用戶"}
                {seller?.rating_count ? ` · ${seller.rating_count} 個評價` : " · 暫無評價"}
              </div>
            </div>
          </div>

          <div className="desc-box">
            <h3>物品描述</h3>
            <p>{listing.description || "卖家没有其他描述。"}</p>
          </div>

          {isSold ? (
            <div className="sold-banner">✓ 此物品已經成交，不接受洽談。</div>
          ) : (
            <ContactButtons whatsapp={listing.whatsapp} wechatId={listing.wechat_id} title={listing.title} />
          )}

          <div className="safety-note">
            <b>⚠️ 安全交易提示</b><br />
            本平台只容許寵物「用品」交易，嚴禁活體買賣、認養配對或任何形式的動物轉讓。
            建議面交時檢查物品、當面點數，唔好提前過數。
          </div>

          {!isSold && <ReportButton listingId={listing.id} />}

          {/* 評價區 */}
          <div className="reviews-section">
            <h3 className="reviews-title">交易評價 {reviews.length > 0 && <span>({reviews.length})</span>}</h3>
            {reviews.length === 0 ? (
              <p className="reviews-empty">暫時未有評價。成交後買賣雙方可以喺度留低交易經驗。</p>
            ) : (
              <div className="review-list">
                {reviews.map((r) => {
                  const dirLabel = r.direction === 'seller_to_buyer' ? '卖家→买家' : '买家→卖家'
                  return (
                    <div className="review-item" key={r.id}>
                      <div className="review-head">
                        <AvatarImage src={reviewerMap.get(r.reviewer_id)?.avatar_url}
                          name={reviewerMap.get(r.reviewer_id)?.display_name || "毛孩用戶"}
                          className="avatar" style={{ width: 28, height: 28, fontSize: 12 }} />
                        <Link href={`/users/${r.reviewer_id}`}>
                          <b>{reviewerMap.get(r.reviewer_id)?.display_name || "毛孩用戶"}</b>
                        </Link>
                        <span className="review-dir">{dirLabel}</span>
                        <span className="review-stars">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                        <span className="review-date">{fmtDate(r.created_at)}</span>
                      </div>
                      {r.comment && <p className="review-comment">{r.comment}</p>}
                    </div>
                  )
                })}
              </div>
            )}

            {canReviewAsBuyer && (
              <ReviewForm listingId={listing.id} direction="buyer_to_seller" title="評價卖家 · 交易經驗如何？" />
            )}
            {canReviewAsSeller && (
              <ReviewForm listingId={listing.id} direction="seller_to_buyer" title="評價买家 · 對方交收如何？" />
            )}
            {alreadyReviewed && <div className="reviewed-hint">✓ 你已經評價過呢件交易，多謝！</div>}
            {isSeller && isSold && !listing.buyer_id && (
              <p className="reviews-empty">呢件交易未綁定买家，所以你（卖家）唔可以评价對方。下次標記成交時揀選买家，就可以雙向評價。</p>
            )}
            {!user && isSold && (
              <p className="reviews-empty"><Link href="/login" className="review-login">登入</Link> 後，交易雙方可以評價呢次交易。</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

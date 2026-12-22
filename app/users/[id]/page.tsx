import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getSellers, query, queryOne } from "@/lib/db";
import { fmtDate } from "@/lib/types";
import ProfileEditForm from "@/components/ProfileEditForm";
import AvatarImage from "@/components/AvatarImage";
import SignOutButton from "@/components/SignOutButton";
import SetPasswordForm from "@/components/SetPasswordForm";

export const dynamic = 'force-dynamic'

type Review = {
  id: string
  listing_id: string
  reviewer_id: string
  rating: number
  comment: string | null
  direction: string
  created_at: string
}
type Profile = {
  id: string; display_name: string; avatar_url: string | null; whatsapp: string | null;
  wechat_id: string | null; district: string | null; bio: string | null;
  rating_avg: number | string; rating_count: number; is_verified: number; created_at: string;
}

function memberDuration(iso: string) {
  const days = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000))
  if (days < 1) return "今日加入"
  const y = Math.floor(days / 365)
  const m = Math.floor((days % 365) / 30)
  const parts: string[] = []
  if (y > 0) parts.push(`${y} 年`)
  if (m > 0) parts.push(`${m} 個月`)
  if (parts.length === 0) parts.push(`${days} 日`)
  return `已註冊 ${parts.join(" ")}`
}

function ReviewBlock({ title, subtitle, reviews, titleMap, reviewerMap }: {
  title: string
  subtitle: string
  reviews: Review[]
  titleMap: Map<string, string>
  reviewerMap: Awaited<ReturnType<typeof getSellers>>
}) {
  const avg = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : "—"
  return (
    <div className="profile-review-block">
      <div className="profile-review-head">
        <b>{title}</b>
        <span>{reviews.length} 個評價 · 平均 {avg} ★</span>
      </div>
      <p className="profile-review-sub">{subtitle}</p>
      {reviews.length === 0 ? (
        <p className="reviews-empty">暫時未有呢類評價。</p>
      ) : (
        <div className="review-list">
          {reviews.map((r) => (
            <div className="review-item" key={r.id}>
              <div className="review-head">
                <AvatarImage src={reviewerMap.get(r.reviewer_id)?.avatar_url}
                  name={reviewerMap.get(r.reviewer_id)?.display_name || "平台用戶"}
                  className="avatar" style={{ width: 28, height: 28, fontSize: 12 }} />
                <Link href={`/users/${r.reviewer_id}`}>
                  <b>{reviewerMap.get(r.reviewer_id)?.display_name || "平台用戶"}</b>
                </Link>
                <span className="review-stars">{"★".repeat(r.rating)}</span>
                <span className="review-date">{fmtDate(r.created_at)}</span>
              </div>
              {titleMap.get(r.listing_id) && (
                <div className="review-listing">關於：{titleMap.get(r.listing_id)}</div>
              )}
              {r.comment && <p className="review-comment">{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getCurrentUser()

  const profile = await queryOne<Profile & Record<string, unknown>>(
    `SELECT id, display_name, avatar_url, whatsapp, wechat_id, district, bio,
            rating_avg, rating_count, is_verified, created_at
     FROM profiles WHERE id = ? LIMIT 1`,
    [id]
  )

  if (!profile) {
    return (
      <div className="container">
        <div className="empty">
          <div className="empty-emoji">🐾</div>
          <p>搵唔到呢個用戶。</p>
          <Link href="/" className="btn" style={{ marginTop: 14 }}>返回列表</Link>
        </div>
      </div>
    )
  }

  const isMe = !!user && user.id === id

  const reviewRows = await query<Review & Record<string, unknown>>(
    `SELECT id, listing_id, reviewer_id, rating, comment, direction, created_at
     FROM reviews WHERE reviewee_id = ? ORDER BY created_at DESC`,
    [id]
  )
  const reviews: Review[] = reviewRows

  const listingIds = [...new Set(reviews.map((r) => r.listing_id))]
  let titleMap = new Map<string, string>()
  if (listingIds.length) {
    const ph = listingIds.map(() => '?').join(',')
    const listingRows = await query<{ id: string; title: string } & Record<string, unknown>>(
      `SELECT id, title FROM listings WHERE id IN (${ph})`, listingIds
    )
    titleMap = new Map(listingRows.map((l) => [l.id, l.title]))
  }

  const reviewerMap = await getSellers([...new Set(reviews.map((r) => r.reviewer_id))])

  const asBuyer = reviews.filter((r) => r.direction === "seller_to_buyer")
  const asSeller = reviews.filter((r) => r.direction === "buyer_to_seller")

  const [activeRow] = await query<{ c: number } & Record<string, unknown>>(
    `SELECT COUNT(*) AS c FROM listings WHERE seller_id = ? AND status = 'active'`, [id]
  )
  const [soldRow] = await query<{ c: number } & Record<string, unknown>>(
    `SELECT COUNT(*) AS c FROM listings WHERE seller_id = ? AND status = 'sold'`, [id]
  )
  const activeListings = Number(activeRow?.c) || 0
  const soldListings = Number(soldRow?.c) || 0

  return (
    <div className="container" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <div className="crumb"><Link href="/">瀏覽</Link> / 用戶資料</div>

      <section className="profile-hero">
        <AvatarImage src={profile.avatar_url} name={profile.display_name} className="avatar profile-avatar" />
        <div className="profile-main">
          <h1>
            {profile.display_name}
            {!!profile.is_verified && <span className="verified" title="已驗證"> ✓ 已驗證</span>}
          </h1>
          <div className="profile-sub">
            📍 {profile.district || "未設定地區"} · 🗓️ {fmtDate(profile.created_at)}（{memberDuration(profile.created_at)}）
          </div>
          {profile.bio && <p className="profile-bio">{profile.bio}</p>}
          <div className="profile-stats">
            <div><b>{(Number(profile.rating_avg) || 0).toFixed(1)} ★</b><span>綜合評分</span></div>
            <div><b>{profile.rating_count}</b><span>總評價數</span></div>
            <div><b>{activeListings}</b><span>上架中</span></div>
            <div><b>{soldListings}</b><span>已成交</span></div>
          </div>
        </div>
        {isMe && (
          <div className="profile-side">
            <Link href="/post" className="btn">＋ 刊登物品</Link>
            {profile.whatsapp && (
              <span className="profile-phone">預設 WhatsApp：{profile.whatsapp}</span>
            )}
            {profile.wechat_id && (
              <span className="profile-phone">預設 WeChat ID：{profile.wechat_id}</span>
            )}
            <SignOutButton />
          </div>
        )}
      </section>

      {isMe && (
        <>
          <ProfileEditForm initial={{
            display_name: profile.display_name,
            whatsapp: profile.whatsapp || "",
            wechat_id: profile.wechat_id || "",
            avatar_url: profile.avatar_url || null,
            district: profile.district || "",
            bio: profile.bio || "",
          }} />
          <SetPasswordForm />
        </>
      )}

      <div className="profile-reviews">
        <h2>交易評價</h2>
        <ReviewBlock
          title="🛒 作為買家收到嘅評價"
          subtitle="由卖家喺成交後畀嘅評價"
          reviews={asBuyer}
          titleMap={titleMap}
          reviewerMap={reviewerMap}
        />
        <ReviewBlock
          title="🏷️ 作為卖家收到嘅評價"
          subtitle="由买家畀嘅評價"
          reviews={asSeller}
          titleMap={titleMap}
          reviewerMap={reviewerMap}
        />
      </div>
    </div>
  );
}

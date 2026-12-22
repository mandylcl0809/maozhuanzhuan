import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getSellers, query } from "@/lib/db";
import { fmtDate } from "@/lib/types";

export const dynamic = "force-dynamic";

type Notice = {
  id: string;
  icon: string;
  title: string;
  detail: string;
  href: string;
  date: string;
};

type ReviewRow = {
  id: string; listing_id: string; reviewer_id: string; rating: number;
  comment: string | null; direction: string; created_at: string;
}
type ListingLite = { id: string; title: string; updated_at: string }

export default async function Notifications() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="container">
        <div className="empty">
          <div className="empty-emoji">🔔</div>
          <p>登入後就可以喺呢度看到交易同評價通知。</p>
          <Link href="/login" className="btn" style={{ marginTop: 14 }}>登入</Link>
        </div>
      </div>
    );
  }

  const notices: Notice[] = [];

  // 1. 收到的評價
  const reviews = await query<ReviewRow & Record<string, unknown>>(
    `SELECT id, listing_id, reviewer_id, rating, comment, direction, created_at
     FROM reviews WHERE reviewee_id = ? ORDER BY created_at DESC LIMIT 30`,
    [user.id]
  );

  if (reviews.length) {
    const people = await getSellers([...new Set(reviews.map((r) => r.reviewer_id))]);
    const ids = [...new Set(reviews.map((r) => r.listing_id))];
    const ph = ids.map(() => '?').join(',');
    const ls = await query<{ id: string; title: string } & Record<string, unknown>>(
      `SELECT id, title FROM listings WHERE id IN (${ph})`, ids
    );
    const titleMap = new Map(ls.map((l) => [l.id, l.title]));

    for (const r of reviews) {
      const name = people.get(r.reviewer_id)?.display_name || "平台用戶";
      const stars = "★".repeat(r.rating) + "☆".repeat(5 - r.rating);
      const asBuyer = r.direction === "seller_to_buyer";
      notices.push({
        id: r.id,
        icon: asBuyer ? "🏷️" : "🛒",
        title: `${name} 評價了你 · ${stars}`,
        detail: `${asBuyer ? "作為買家" : "作為卖家"} · 「${titleMap.get(r.listing_id) || "一件物品"}」${r.comment ? ` · ${r.comment}` : ""}`,
        href: `/listings/${r.listing_id}`,
        date: r.created_at,
      });
    }
  }

  // 2. 我買到的物品（我是买家）
  const bought = await query<ListingLite & Record<string, unknown>>(
    `SELECT id, title, updated_at FROM listings
     WHERE buyer_id = ? AND status = 'sold' ORDER BY updated_at DESC LIMIT 30`,
    [user.id]
  );
  for (const l of bought) {
    notices.push({
      id: `buy-${l.id}`, icon: "🛍️",
      title: `你買到了「${l.title}」`,
      detail: "交易已成立 · 記得互相評價",
      href: `/listings/${l.id}`, date: l.updated_at,
    });
  }

  // 3. 我賣出的物品（我是卖家）
  const soldListings = await query<ListingLite & Record<string, unknown>>(
    `SELECT id, title, updated_at FROM listings
     WHERE seller_id = ? AND status = 'sold' ORDER BY updated_at DESC LIMIT 30`,
    [user.id]
  );
  for (const l of soldListings) {
    notices.push({
      id: `sold-${l.id}`, icon: "✅",
      title: `你的「${l.title}」已成交`,
      detail: "物品已標記為已出售 · 已從列表移除",
      href: `/listings/${l.id}`, date: l.updated_at,
    });
  }

  notices.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="container">
      <section className="page-head">
        <h1>通知中心 🔔</h1>
        <p>交易、評價同帳戶動態都會喺呢度</p>
      </section>

      {notices.length === 0 ? (
        <div className="empty">
          <div className="empty-emoji">🔔</div>
          <p>暫時冇通知。完成一宗交易或收到評價後，呢度就會有更新。</p>
          <Link href="/" className="btn" style={{ marginTop: 14 }}>去瀏覽好物</Link>
        </div>
      ) : (
        <div className="notice-list">
          {notices.map((n) => (
            <Link key={n.id} href={n.href} className="notice-item">
              <span className="notice-icon">{n.icon}</span>
              <span className="notice-body">
                <b>{n.title}</b>
                <span className="notice-detail">{n.detail}</span>
                <span className="notice-date">{fmtDate(n.date)}</span>
              </span>
              <span className="notice-arrow">›</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

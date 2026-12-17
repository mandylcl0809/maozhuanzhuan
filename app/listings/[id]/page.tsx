import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient, getSellers } from "@/lib/supabase/server";
import type { Listing } from "@/lib/types";
import { PET_LABEL, CONDITION_LABEL, fmtPrice, fmtDate } from "@/lib/types";
import Gallery from "@/components/Gallery";
import WhatsAppButton from "@/components/WhatsAppButton";
import ReportButton from "@/components/ReportButton";

export const dynamic = 'force-dynamic'

export default async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from("listings")
    .select("*")
    .eq("id", id)
    .eq("status", "active")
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
  const sellerMap = await getSellers([listing.seller_id])
  const seller = sellerMap.get(listing.seller_id)
  const images = listing.images || []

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
          </div>

          <div className="seller-card">
            <span className="avatar">{(seller?.display_name || "毛")[0]}</span>
            <div style={{ flex: 1 }}>
              <div className="seller-name">
                {seller?.display_name || "毛孩之家"}
                {seller?.is_verified && <span className="verified" title="已驗證"> ✓ 已驗證</span>}
              </div>
              <div className="seller-sub">
                <span className="stars">★</span> {seller?.rating_avg?.toFixed(1) || "新用戶"}
                {seller?.rating_count ? ` · ${seller.rating_count} 個評價` : ""}
              </div>
            </div>
          </div>

          <div className="desc-box">
            <h3>物品描述</h3>
            <p>{listing.description || "卖家没有其他描述。"}</p>
          </div>

          <WhatsAppButton phone={listing.whatsapp} title={listing.title} />

          <div className="safety-note">
            <b>⚠️ 安全交易提示</b><br />
            本平台只容許寵物「用品」交易，嚴禁活體買賣、認養配對或任何形式的動物轉讓。
            建議面交時檢查物品、當面點數，唔好提前過數。
          </div>

          <ReportButton listingId={listing.id} />
        </div>
      </div>
    </div>
  );
}

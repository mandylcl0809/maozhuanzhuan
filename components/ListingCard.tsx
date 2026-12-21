import Link from "next/link";
import type { Listing } from "@/lib/types";
import { PET_LABEL, CONDITION_LABEL, fmtPrice, fmtRelativeDate } from "@/lib/types";
import type { Seller } from "@/lib/types";

const EMOJI: Record<string, string> = { dog: "🐶", cat: "🐱", small: "🐹" };

export default function ListingCard({ listing, seller }: { listing: Listing; seller?: Seller }) {
  const cover = listing.images?.[0];
  return (
    <Link href={`/listings/${listing.id}`} className="card">
      <div className={`card-ph ${listing.pet_type}`}>
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt={listing.title} loading="lazy" />
        ) : (
          <span className="ph-emoji">{EMOJI[listing.pet_type] || "🐾"}</span>
        )}
        <span className="cond-badge">{CONDITION_LABEL[listing.condition]}</span>
        <span className="pet-badge">{PET_LABEL[listing.pet_type]}</span>
        <div className="card-ph-foot">
          <span className="ph-dist">📍 {listing.district}</span>
          <span className="ph-time">{fmtRelativeDate(listing.created_at)}</span>
        </div>
      </div>
      <div className="card-body">
        <h3 className="card-title">{listing.title}</h3>
        <div className="card-price">{fmtPrice(listing.price)}</div>
        <div className="card-seller">
          <span className="avatar card-avatar">
            {seller?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={seller.avatar_url} alt={seller?.display_name || "毛孩之家"} loading="lazy" />
            ) : (
              (seller?.display_name || "毛")[0]
            )}
          </span>
          <span>{seller?.display_name || "毛孩之家"}</span>
          {seller?.is_verified && <span className="verified" title="已驗證">✓</span>}
        </div>
      </div>
    </Link>
  );
}

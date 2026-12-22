import ListingCard from "@/components/ListingCard";
import SearchBar from "@/components/SearchBar";
import { searchListings, PAGE_SIZE } from "@/lib/queries";
import { getSellers } from "@/lib/db";

export const dynamic = "force-dynamic";

type SP = {
  q?: string; pet?: string; cat?: string; dist?: string;
  cond?: string; sort?: string; page?: string;
};

function buildUrl(sp: SP, patch: Partial<SP>) {
  const p = new URLSearchParams();
  const merged = { ...sp, ...patch };
  Object.entries(merged).forEach(([k, v]) => {
    if (v && !(k in patch)) p.set(k, String(v));
  });
  Object.entries(patch).forEach(([k, v]) => { if (v) p.set(k, String(v)); });
  const s = p.toString();
  return s ? `/search?${s}` : "/search";
}

export default async function Search({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { listings, total, error } = await searchListings(sp);
  const sellers = await getSellers([...new Set(listings.map((l) => l.seller_id))]);
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const page = Math.max(1, Number(sp.page) || 1);

  return (
    <div className="container">
      <section className="search-hero">
        <h1>查找好物 🔍</h1>
        <p>搜尋寵物用品 · 按關鍵字快速搵好物</p>
      </section>

      <div className="search-area">
        <SearchBar action="/search" defaultValue={sp.q || ""} />
      </div>

      {error ? (
        <div className="empty">
          <div className="empty-emoji">⚠️</div>
          <p>讀取資料失敗，請稍後再試。</p>
        </div>
      ) : listings.length === 0 ? (
        <div className="empty">
          <div className="empty-emoji">🐾</div>
          <p>{sp.q ? `搵唔到「${sp.q}」相關物品，試下其他關鍵字。` : "暂时冇物品，試下搜尋其他關鍵字。"}</p>
        </div>
      ) : (
        <div className="grid">
          {listings.map((l) => (
            <ListingCard key={l.id} listing={l} seller={sellers.get(l.seller_id)} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="more">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <a key={n} href={buildUrl(sp, { page: n === 1 ? undefined : String(n) })}
              className={`chip ${n === page ? "active" : ""}`}
              style={{ margin: "0 3px" }}>{n}</a>
          ))}
        </div>
      )}
    </div>
  );
}

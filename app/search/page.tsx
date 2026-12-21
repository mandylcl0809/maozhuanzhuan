import { createClient, getSellers } from "@/lib/supabase/server";
import ListingCard from "@/components/ListingCard";
import SearchBar from "@/components/SearchBar";
import type { Listing, PetType, Condition } from "@/lib/types";

export const dynamic = "force-dynamic";

type SP = {
  q?: string; pet?: string; cat?: string; dist?: string;
  cond?: string; sort?: string; page?: string;
};

const PAGE_SIZE = 16;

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
  const supabase = await createClient();

  let query = supabase.from("listings").select("*", { count: "exact" }).eq("status", "active");

  if (sp.pet && ["dog", "cat", "small"].includes(sp.pet))
    query = query.eq("pet_type", sp.pet as PetType);
  if (sp.cat && ["用品", "食品", "玩具", "出行", "家居"].includes(sp.cat))
    query = query.eq("category", sp.cat);
  if (sp.dist && ["中西區", "灣仔區", "東區", "南區", "油尖旺區", "深水埗區",
    "九龍城區", "黃大仙區", "觀塘區", "葵青區", "荃灣區", "屯門區",
    "元朗區", "北區", "大埔區", "沙田區", "西貢區", "離島區"].includes(sp.dist))
    query = query.eq("district", sp.dist);
  if (sp.cond && ["new", "like_new", "good"].includes(sp.cond))
    query = query.eq("condition", sp.cond as Condition);
  if (sp.q) {
    const kw = sp.q.replace(/[%,.()]/g, " ").trim();
    if (kw) query = query.or(`title.ilike.%${kw}%,description.ilike.%${kw}%`);
  }

  const sortCol = sp.sort === "price_asc" || sp.sort === "price_desc" ? "price" : "created_at";
  const asc = sp.sort === "price_asc";
  query = query.order(sortCol, { ascending: asc });

  const page = Math.max(1, Number(sp.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await query.range(from, from + PAGE_SIZE - 1);

  const listings: Listing[] = data || [];
  const sellers = await getSellers([...new Set(listings.map((l) => l.seller_id))]);
  const total = count || 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="container">
      <section className="search-hero">
        <h1>查找好物 🔍</h1>
        <p>搜尋寵物用品 · 按關鍵字快速搵好物</p>
      </section>

      <div className="filters">
        <SearchBar action="/search" defaultValue={sp.q || ""} />
        <div className="filter-foot">
          <span className="result-count">{sp.q ? `「${sp.q}」的搜尋結果 · ` : ""}共 {total} 件物品</span>
          {sp.q && <a href="/search" className="btn btn-outline" style={{ padding: "7px 13px" }}>清除搜尋</a>}
        </div>
      </div>

      {error ? (
        <div className="empty">
          <div className="empty-emoji">⚠️</div>
          <p>讀取資料失敗：{error.message}</p>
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

import Link from "next/link";
import { createClient, getSellers } from "@/lib/supabase/server";
import ListingCard from "@/components/ListingCard";
import { DISTRICTS, PET_LABEL, CONDITION_LABEL } from "@/lib/types";
import type { Listing, PetType, Condition } from "@/lib/types";

export const dynamic = 'force-dynamic'

type SP = {
  q?: string; pet?: string; cat?: string; dist?: string;
  cond?: string; sort?: string; page?: string
}

const PAGE_SIZE = 16

function buildUrl(sp: SP, patch: Partial<SP>) {
  const p = new URLSearchParams()
  const merged = { ...sp, ...patch }
  Object.entries(merged).forEach(([k, v]) => {
    if (v && !(k in patch)) p.set(k, String(v))
  })
  Object.entries(patch).forEach(([k, v]) => { if (v) p.set(k, String(v)) })
  const s = p.toString()
  return s ? `/?${s}` : "/"
}

export default async function Home({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const supabase = await createClient()

  let query = supabase.from("listings").select("*", { count: "exact" }).eq("status", "active")

  if (sp.pet && ["dog", "cat", "small"].includes(sp.pet))
    query = query.eq("pet_type", sp.pet as PetType)
  if (sp.cat && ["用品", "食品", "玩具", "出行", "家居"].includes(sp.cat))
    query = query.eq("category", sp.cat)
  if (sp.dist && DISTRICTS.includes(sp.dist))
    query = query.eq("district", sp.dist)
  if (sp.cond && ["new", "like_new", "good"].includes(sp.cond))
    query = query.eq("condition", sp.cond as Condition)
  if (sp.q) {
    const kw = sp.q.replace(/[%,.()]/g, " ").trim()
    if (kw) query = query.or(`title.ilike.%${kw}%,description.ilike.%${kw}%`)
  }

  const sortCol = sp.sort === "price_asc" || sp.sort === "price_desc" ? "price" : "created_at"
  const asc = sp.sort === "price_asc"
  query = query.order(sortCol, { ascending: asc })

  const page = Math.max(1, Number(sp.page) || 1)
  const from = (page - 1) * PAGE_SIZE
  const { data, count, error } = await query.range(from, from + PAGE_SIZE - 1)

  const listings: Listing[] = data || []
  const sellers = await getSellers([...new Set(listings.map((l) => l.seller_id))])
  const total = count || 0
  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="container">
      <section className="hero">
        <div className="hero-row">
          <div>
            <h1>給閒置用品，找個新主人 🐾</h1>
            <p>香港寵物二手市集 · 面交為主 · 只做用品，不做活體</p>
          </div>
          <Link href="/post" className="btn btn-lg">＋ 刊登物品</Link>
        </div>
      </section>

      <div className="filters">
        <div className="chips">
          <a href={buildUrl(sp, { pet: undefined, page: undefined })}
            className={`chip ${!sp.pet ? "active" : ""}`}>全部毛孩</a>
          {(["dog", "cat", "small"] as const).map((p) => (
            <a key={p} href={buildUrl(sp, { pet: p, page: undefined })}
              className={`chip ${sp.pet === p ? "active" : ""}`}>{PET_LABEL[p]}</a>
          ))}
        </div>
        <form className="filter-form" action="/" method="get">
          <input type="hidden" name="pet" value={sp.pet || ""} />
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input name="q" defaultValue={sp.q || ""} placeholder="搜尋物品，例如：狗籠、貓抓板" />
          </div>
          <select name="cat" defaultValue={sp.cat || ""} aria-label="分類">
            <option value="">所有分類</option>
            {["用品", "食品", "玩具", "出行", "家居"].map((c) => <option key={c}>{c}</option>)}
          </select>
          <select name="dist" defaultValue={sp.dist || ""} aria-label="地區">
            <option value="">全港</option>
            {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
          </select>
          <select name="cond" defaultValue={sp.cond || ""} aria-label="状况">
            <option value="">任何状况</option>
            <option value="new">全新</option>
            <option value="like_new">九成新</option>
            <option value="good">二手良好</option>
          </select>
          <select name="sort" defaultValue={sp.sort || ""} aria-label="排序">
            <option value="">最新刊登</option>
            <option value="price_asc">價格由低至高</option>
            <option value="price_desc">價格由高至低</option>
          </select>
          <button type="submit" className="btn">篩選</button>
        </form>
        <div className="filter-foot">
          <span className="result-count">共 {total} 件物品</span>
          {(sp.q || sp.cat || sp.dist || sp.cond || sp.pet) && (
            <a href="/" className="btn btn-outline" style={{ padding: '7px 13px' }}>清除篩選</a>
          )}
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
          <p>暂时冇符合嘅物品。試下清除篩選，或者做第一個刊登！</p>
          <Link href="/post" className="btn" style={{ marginTop: 14 }}>刊登物品</Link>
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
              style={{ margin: '0 3px' }}>{n}</a>
          ))}
        </div>
      )}
    </div>
  );
}

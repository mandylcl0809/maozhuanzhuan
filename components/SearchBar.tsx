"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const KEY = "mzz_recent_searches";
const MAX = 8;

export default function SearchBar({ action, defaultValue = "" }: {
  action: string;
  defaultValue?: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState(defaultValue);
  const [recent, setRecent] = useState<string[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => { setQ(defaultValue); }, [defaultValue]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setRecent(JSON.parse(raw));
    } catch {}
  }, []);

  function runSearch(term: string) {
    const kw = term.trim();
    if (!kw) return;
    const next = [kw, ...recent.filter((x) => x !== kw)].slice(0, MAX);
    setRecent(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    setOpen(false);
    router.push(`${action}?q=${encodeURIComponent(kw)}`);
  }

  function clearRecent() {
    setRecent([]);
    try { localStorage.removeItem(KEY); } catch {}
  }

  return (
    <>
      <div className="search-row">
        <form className="search-row-form" onSubmit={(e) => { e.preventDefault(); runSearch(q); }}>
          <div className="search-box">
            <button type="submit" className="search-icon" aria-label="搜尋">🔍</button>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="搜尋物品，例如：狗籠、貓抓板"
            />
          </div>
        </form>
        <button type="button" className="search-more" onClick={() => setOpen(true)}>更多</button>
      </div>

      {open && (
        <div className="search-overlay" role="dialog" aria-modal="true">
          <div className="search-overlay-inner">
            <div className="so-head">
              <button className="so-back" onClick={() => setOpen(false)}>‹ 返回</button>
              <h2>最近搜尋</h2>
              <button className="so-clear" onClick={clearRecent}>清除</button>
            </div>

            <form className="so-form" onSubmit={(e) => { e.preventDefault(); runSearch(q); }}>
              <div className="search-box">
                <button type="submit" className="search-icon" aria-label="搜尋">🔍</button>
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="輸入關鍵字搜尋" autoFocus />
              </div>
            </form>

            {recent.length === 0 ? (
              <div className="so-empty">
                <div className="empty-emoji">🔍</div>
                <p>暫時冇搜尋記錄</p>
                <p className="so-hint">搜尋過嘅字串會喺呢度出現</p>
              </div>
            ) : (
              <div className="so-list">
                {recent.map((term) => (
                  <button key={term} className="so-item" onClick={() => runSearch(term)}>
                    <span className="so-item-icon">🕘</span>
                    <span className="so-item-text">{term}</span>
                    <span className="so-item-arrow">›</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

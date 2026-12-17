'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { markSold, searchUsers, type UserHit } from '@/app/actions/deal'

export default function MarkSoldButton({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false)
  const [kw, setKw] = useState('')
  const [results, setResults] = useState<UserHit[]>([])
  const [chosen, setChosen] = useState<UserHit | null>(null)
  const [searched, setSearched] = useState(false)
  const [pending, startTransition] = useTransition()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  // 成交同時評價买家
  const [withReview, setWithReview] = useState(true)
  const [rating, setRating] = useState(5)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const router = useRouter()

  function doSearch() {
    startTransition(async () => {
      const res = await searchUsers(kw)
      if (res.ok) { setResults(res.users || []); setSearched(true) }
    })
  }

  function confirm() {
    const reviewText = chosen && withReview ? `，同時畀 ${rating} 星評價「${chosen.display_name}」` : ''
    if (!window.confirm(chosen
      ? `確認已面交收錢？將綁定买家「${chosen.display_name}」${reviewText}。`
      : '確認已面交收錢？唔綁定买家嘅話，將來只有买家可以單向評價。')) return
    startTransition(async () => {
      const res = await markSold(
        listingId,
        chosen?.id || null,
        chosen && withReview ? { rating, comment } : null
      )
      if (res.ok) {
        setOpen(false)
        router.refresh()
      } else {
        setMsg({ ok: false, text: res.error || '失敗' })
      }
    })
  }

  if (!open) {
    return (
      <div style={{ marginTop: 10 }}>
        <button className="btn btn-outline" style={{ padding: '8px 14px', fontSize: 13 }}
          onClick={() => { setMsg(null); setOpen(true) }}>
          ✓ 標記已售
        </button>
        {msg && !msg.ok && <div className="form-msg err" style={{ marginTop: 8, marginBottom: 0 }}>{msg.text}</div>}
      </div>
    )
  }

  return (
    <div className="sold-dialog">
      <div className="sold-dialog-head">
        <b>標記成交 · 揀买家 · 順便評價</b>
        <button className="dialog-x" onClick={() => setOpen(false)} aria-label="關閉">✕</button>
      </div>
      <p className="sold-dialog-tip">搜尋买家嘅顯示名稱（註冊用戶先揀到）。綁定後可以一次過畀評價。</p>
      <div className="user-search">
        <input value={kw} onChange={(e) => setKw(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); doSearch() } }}
          placeholder="輸入买家名稱，例如：小明" />
        <button className="btn" onClick={doSearch} disabled={pending || !kw.trim()}
          style={{ padding: '8px 14px' }}>搜尋</button>
      </div>

      {chosen && (
        <div className="user-chosen">
          ✓ 已揀：<b>{chosen.display_name}</b>
          {chosen.district && <span> · {chosen.district}</span>}
          <button onClick={() => setChosen(null)} className="user-clear">更改</button>
        </div>
      )}

      {results.length > 0 && (
        <div className="user-results">
          {results.map((u) => (
            <button key={u.id}
              className={`user-result ${chosen?.id === u.id ? 'sel' : ''}`}
              onClick={() => setChosen(u)}>
              <span className="avatar" style={{ width: 30, height: 30, fontSize: 12 }}>{u.display_name[0]}</span>
              <span>{u.display_name}</span>
              {u.district && <span className="user-dist">{u.district}</span>}
            </button>
          ))}
        </div>
      )}
      {searched && results.length === 0 && (
        <p className="sold-dialog-tip">搵唔到相符嘅用戶。可以唔綁定直接成交，或者叫對方先註冊。</p>
      )}

      {chosen && (
        <div className="review-form sold-review">
          <label className="review-toggle">
            <input type="checkbox" checked={withReview}
              onChange={(e) => setWithReview(e.target.checked)} />
            成交同時評價买家「{chosen.display_name}」
          </label>
          {withReview && (
            <>
              <div className="star-input" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n}
                    className={`star-btn ${n <= (hover || rating) ? 'on' : ''}`}
                    onMouseEnter={() => setHover(n)}
                    onClick={() => setRating(n)}
                    aria-label={`${n} 星`}>★</button>
                ))}
                <span className="star-label">{rating} / 5 星</span>
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="簡短講下交易經驗（選填，最多 300 字）"
                maxLength={300}
                rows={2}
              />
            </>
          )}
        </div>
      )}

      <div className="sold-dialog-actions">
        <button className="btn btn-outline" onClick={() => setOpen(false)} disabled={pending}>取消</button>
        <button className="btn" onClick={confirm} disabled={pending}>
          {pending ? '處理中…' : (chosen
            ? (withReview ? '確認成交並評價' : '確認成交並綁定')
            : '唔綁定，直接成交')}
        </button>
      </div>
      {msg && !msg.ok && <div className="form-msg err" style={{ marginTop: 10, marginBottom: 0 }}>{msg.text}</div>}
    </div>
  )
}

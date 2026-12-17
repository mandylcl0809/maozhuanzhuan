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
  const router = useRouter()

  function doSearch() {
    startTransition(async () => {
      const res = await searchUsers(kw)
      if (res.ok) { setResults(res.users || []); setSearched(true) }
    })
  }

  function confirm() {
    if (!window.confirm(chosen
      ? `確認已面交收錢？將綁定买家「${chosen.display_name}」，雙方可以互相評價。`
      : '確認已面交收錢？唔綁定买家嘅話，將來只有买家可以單向評價。')) return
    startTransition(async () => {
      const res = await markSold(listingId, chosen?.id || null)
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
        <b>標記成交 · 揀买家</b>
        <button className="dialog-x" onClick={() => setOpen(false)} aria-label="關閉">✕</button>
      </div>
      <p className="sold-dialog-tip">搜尋买家嘅顯示名稱（註冊用戶先揀到）。綁定後雙方可以互相評價。</p>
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

      <div className="sold-dialog-actions">
        <button className="btn btn-outline" onClick={() => setOpen(false)} disabled={pending}>取消</button>
        <button className="btn" onClick={confirm} disabled={pending}>
          {pending ? '處理中…' : (chosen ? '確認成交並綁定' : '唔綁定，直接成交')}
        </button>
      </div>
      {msg && !msg.ok && <div className="form-msg err" style={{ marginTop: 10, marginBottom: 0 }}>{msg.text}</div>}
    </div>
  )
}

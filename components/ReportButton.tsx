'use client'

import { useState } from 'react'
import { reportListing } from '@/app/actions/profile'

const REASONS = [
  { value: 'live_animal', label: '涉及活體買賣' },
  { value: 'scam', label: '疑似詐騙' },
  { value: 'prohibited', label: '違禁物品' },
  { value: 'other', label: '其他' },
]

export default function ReportButton({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    const form = new FormData(e.currentTarget)
    const res = await reportListing({
      listingId,
      reason: String(form.get('reason')),
      detail: String(form.get('detail') || ''),
    })
    setBusy(false)
    if (!res.ok) { alert(res.error || '舉報失敗'); return }
    setDone(true)
    setOpen(false)
  }

  if (done) return <p className="report-link" style={{ color: 'var(--green)' }}>✓ 已收到舉報，多謝你幫手把關</p>

  return (
    <div>
      {!open ? (
        <button className="report-link" onClick={() => setOpen(true)}>⚑ 舉報此刊登</button>
      ) : (
        <form onSubmit={submit} style={{ marginTop: 10, display: 'grid', gap: 8 }}>
          <select name="reason" required>
            {REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
          <input name="detail" placeholder="補充說明（選填）" maxLength={500} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn" disabled={busy} style={{ padding: '8px 14px' }}>
              {busy ? '提交中…' : '提交舉報'}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setOpen(false)} style={{ padding: '8px 14px' }}>取消</button>
          </div>
        </form>
      )}
    </div>
  )
}

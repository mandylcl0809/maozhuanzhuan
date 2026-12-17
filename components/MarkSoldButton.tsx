'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { markSold } from '@/app/actions/deal'

export default function MarkSoldButton({ listingId }: { listingId: string }) {
  const [pending, startTransition] = useTransition()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const router = useRouter()

  function handle() {
    if (!window.confirm('確認已經面交完成、收到款項？標記後物品會由列表移除。')) return
    startTransition(async () => {
      const res = await markSold(listingId)
      setMsg({ ok: res.ok, text: res.ok ? (res.message || '已標記成交') : (res.error || '失敗') })
      if (res.ok) setTimeout(() => router.refresh(), 900)
    })
  }

  return (
    <div style={{ marginTop: 10 }}>
      <button className="btn btn-outline" style={{ padding: '8px 14px', fontSize: 13 }}
        onClick={handle} disabled={pending}>
        {pending ? '處理中…' : '✓ 標記已售'}
      </button>
      {msg && (
        <div className={`form-msg ${msg.ok ? 'ok' : 'err'}`} style={{ marginTop: 8, marginBottom: 0 }}>
          {msg.text}
        </div>
      )}
    </div>
  )
}

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createReview } from '@/app/actions/deal'
import type { ReviewDirection } from '@/lib/types'

export default function ReviewForm({ listingId, direction, title }: {
  listingId: string
  direction: ReviewDirection
  title: string
}) {
  const [rating, setRating] = useState(5)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [pending, startTransition] = useTransition()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const router = useRouter()

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMsg(null)
    startTransition(async () => {
      const res = await createReview({ listingId, rating, comment, direction })
      setMsg({ ok: res.ok, text: res.ok ? (res.message || '多謝評價') : (res.error || '失敗') })
      if (res.ok) {
        setComment('')
        setTimeout(() => router.refresh(), 900)
      }
    })
  }

  return (
    <form className="review-form" onSubmit={submit}>
      <h3>{title}</h3>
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
        placeholder="简短講下交易經驗（選填，最多 300 字）"
        maxLength={300}
        rows={3}
      />
      <button type="submit" className="btn" disabled={pending}>
        {pending ? '提交中…' : '提交評價'}
      </button>
      {msg && <div className={`form-msg ${msg.ok ? 'ok' : 'err'}`} style={{ marginTop: 10, marginBottom: 0 }}>{msg.text}</div>}
    </form>
  )
}

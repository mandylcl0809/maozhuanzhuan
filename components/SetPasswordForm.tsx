'use client'

import { useState } from 'react'
import { updatePassword } from '@/app/actions/auth'

export default function SetPasswordForm() {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [kind, setKind] = useState<'ok' | 'err'>('err')

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMsg('')
    if (password.length < 6) {
      setKind('err')
      setMsg('密碼最少 6 位。')
      return
    }
    if (password !== confirm) {
      setKind('err')
      setMsg('兩次輸入嘅密碼唔一樣。')
      return
    }
    setBusy(true)
    const res = await updatePassword(password)
    setBusy(false)
    if (!res.ok) {
      setKind('err')
      setMsg('設定失敗：' + (res.error || '請稍後再試'))
      return
    }
    setKind('ok')
    setMsg('✅ 密碼已設定／更新，日後可以用電郵 + 密碼登入。')
    setPassword('')
    setConfirm('')
  }

  return (
    <div className="set-password-card">
      <h3>設定／更改密碼</h3>
      <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 0 }}>
        喺呢度可以更改你的登入密碼。更改後下次登入要用新密碼。
      </p>
      <form onSubmit={submit}>
        <div className="field">
          <label>密碼 <span style={{ color: 'var(--muted)', fontWeight: 400 }}>（至少 6 位）</span></label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            minLength={6} required placeholder="設定一個密碼" />
        </div>
        <div className="field">
          <label>確認密碼</label>
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
            minLength={6} required placeholder="再輸入一次" />
        </div>
        <button type="submit" className="btn" disabled={busy}>
          {busy ? '儲存中…' : '設定／更新密碼'}
        </button>
      </form>
      {msg && <div className={`form-msg ${kind}`} style={{ marginTop: 10, marginBottom: 0 }}>{msg}</div>}
    </div>
  )
}

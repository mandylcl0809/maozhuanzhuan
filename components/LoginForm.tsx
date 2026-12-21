'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function LoginForm() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [msg, setMsg] = useState('')
  const [googleBusy, setGoogleBusy] = useState(false)

  async function sendMagicLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${location.origin}/auth/callback` }
    })
    setBusy(false)
    if (error) { setMsg('寄送失敗：' + error.message); return }
    setSent(true)
  }

  async function google() {
    setGoogleBusy(true)
    setMsg('')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${location.origin}/auth/callback` }
    })
    if (error) {
      setMsg('Google 登入失敗：' + error.message + '（需先在 Supabase 啟用 Google Provider）')
      setGoogleBusy(false)
    }
  }

  return (
    <div className="form-card">
      {sent ? (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <div style={{ fontSize: 48, marginBottom: 10 }}>📧</div>
          <h2 style={{ marginTop: 0 }}>檢查你嘅電郵</h2>
          <p style={{ color: 'var(--muted)' }}>
            我哋已經寄咗登入連結到 <b>{email}</b>。<br />
            開啟連結就會自動登入（連結 1 小時內有效）。
          </p>
          <p style={{ fontSize: 13, color: 'var(--muted)' }}>
            用 App 收郵件的話，直接撳連結就會自動返入 App 登入。<br />
            如果彈去咗瀏覽器，請用「分享／開啟方式 → 毛轉轉」開啟連結。
          </p>
          <p style={{ fontSize: 13, color: 'var(--muted)' }}>收唔到？檢查吓垃圾郵件，或者重新輸入一次。</p>
          <button className="btn btn-outline" onClick={() => setSent(false)} style={{ marginTop: 8 }}>用另一個電郵</button>
        </div>
      ) : (
        <>
          <h2 style={{ marginTop: 0 }}>📧 電郵無密碼登入</h2>
          <p style={{ color: 'var(--muted)', marginTop: 0 }}>
            輸入電郵，我哋會寄一條登入連結你 — 唔使記密碼。
          </p>
          {msg && <div className="form-msg err">{msg}</div>}
          <form onSubmit={sendMagicLink}>
            <div className="field">
              <label>電郵地址</label>
              <input type="email" required value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com" />
            </div>
            <button type="submit" className="btn btn-lg btn-block" disabled={busy}>
              {busy ? '寄送中…' : '寄送登入連結'}
            </button>
          </form>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '22px 0', color: 'var(--muted)', fontSize: 13 }}>
            <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            或者
            <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          </div>

          <button className="btn btn-outline btn-block btn-lg" onClick={google} disabled={googleBusy}>
            {googleBusy ? '連接中…' : '🔵 用 Google 登入'}
          </button>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 10, marginBottom: 0 }}>
            Google 登入需管理員先在 Supabase 啟用 Provider。未啟用前請用上面的電郵登入。
          </p>
        </>
      )}
    </div>
  )
}

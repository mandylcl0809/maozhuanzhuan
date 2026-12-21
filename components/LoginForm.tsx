'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const COOLDOWN_KEY = 'mzzz_otp_last_sent'
const COOLDOWN_SEC = 60

function isRateLimit(message: string) {
  const m = message.toLowerCase()
  return m.includes('rate limit') || m.includes('too many') ||
         m.includes('429') || m.includes('limit exceeded') || m.includes('安全')
}

function isSignupDisabled(message: string) {
  const m = message.toLowerCase()
  return (m.includes('signup') || m.includes('sign ups') || m.includes('sign-ups')) &&
         (m.includes('disabled') || m.includes('not allowed') || m.includes('disable'))
}

type Mode = 'login' | 'register' | 'magic' | 'sent'

export default function LoginForm() {
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [msgKind, setMsgKind] = useState<'err' | 'info' | 'ok'>('err')
  const [cooldown, setCooldown] = useState(0)
  const [googleBusy, setGoogleBusy] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const last = Number(localStorage.getItem(COOLDOWN_KEY) || 0)
    if (!last) return
    const tick = () => {
      const left = Math.ceil((last + COOLDOWN_SEC * 1000 - Date.now()) / 1000)
      if (left <= 0) {
        setCooldown(0)
        localStorage.removeItem(COOLDOWN_KEY)
      } else {
        setCooldown(left)
      }
    }
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])

  function switchMode(m: Mode) {
    setMode(m)
    setMsg('')
    setPassword('')
  }

  function startCooldown() {
    localStorage.setItem(COOLDOWN_KEY, String(Date.now()))
    setCooldown(COOLDOWN_SEC)
  }

  function done() {
    router.replace('/')
    router.refresh()
  }

  async function signIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setMsg('')
    setMsgKind('err')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    })
    setBusy(false)
    if (error) {
      if (error.message.includes('Invalid login')) {
        setMsgKind('info')
        setMsg('電郵或密碼不正確。如果呢個電郵之前係用電郵連結註冊／登入，可能未設過密碼 —— 請撳下面「用電郵連結登入」，入去後喺「我的 → 編輯資料」設定密碼，日後就可以用密碼登入。')
      } else {
        setMsg('登入失敗：' + error.message)
      }
      return
    }
    setMsgKind('ok')
    setMsg('登入成功，正在返回…')
    done()
  }

  async function signUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    if (password.length < 6) {
      setMsg('密碼至少 6 位。')
      return
    }
    setBusy(true)
    setMsg('')
    setMsgKind('err')
    const supabase = createClient()
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name.trim() || email.split('@')[0] },
        emailRedirectTo: `${location.origin}/auth/callback`
      }
    })
    setBusy(false)
    if (error) {
      if (isSignupDisabled(error.message)) {
        setMsgKind('info')
        setMsg('管理員尚未喺 Supabase 開啟新用戶註冊。請到 Supabase → Authentication → Providers → Email，確認「Enable Email provider」同「Allow new users to sign up」都係 ON，再 Save。')
      } else if (/already registered|email_exists|user already exists/i.test(error.message)) {
        setMsgKind('info')
        setMsg('呢個電郵已經註冊過。請改用「登入」tab，或者撳下面「用電郵連結登入」直接入去；入去後可以喺「我的 → 編輯資料」設定密碼。')
      } else if (isRateLimit(error.message)) {
        setMsgKind('info')
        setMsg('註冊人數太多，請稍後再試，或改用下方「電郵連結」方式。')
      } else {
        setMsg('註冊失敗：' + error.message)
      }
      return
    }
    // Supabase 對已存在 email 會回傳 identities 為空嘅假 user（Confirm email 开启時）
    if (data.user && Array.isArray((data.user as any).identities) && (data.user as any).identities.length === 0) {
      setMsgKind('info')
      setMsg('呢個電郵已經註冊過。請改用「登入」tab，或者撳下面「用電郵連結登入」直接入去；入去後可以喺「我的 → 編輯資料」設定密碼。')
      return
    }
    // 若 Supabase 已關閉 Confirm email，signUp 會直接回傳 session
    if (data.session) {
      setMsgKind('ok')
      setMsg('註冊成功，正在返回…')
      done()
    } else {
      setMode('sent')
      setMsgKind('info')
      setMsg('')
    }
  }

  async function sendMagicLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy || cooldown > 0) return
    setBusy(true)
    setMsg('')
    setMsgKind('err')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${location.origin}/auth/callback` }
    })
    setBusy(false)
    if (error) {
      if (isSignupDisabled(error.message)) {
        setMsgKind('info')
        setMsg('管理員尚未喺 Supabase 開啟新用戶註冊。請到 Supabase → Authentication → Providers → Email，確認「Enable Email provider」同「Allow new users to sign up」都係 ON，再 Save。')
      } else if (isRateLimit(error.message)) {
        setMsgKind('info')
        setMsg('短時間內登入的人太多，Supabase 內建電郵每小時全站只寄到 2 封，額數已用完。請等約 1 小時再試，或者直接開啟之前收到嘅登入連結（1 小時內有效）。')
        startCooldown()
      } else {
        setMsg('寄送失敗：' + error.message)
      }
      return
    }
    startCooldown()
    setMode('sent')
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

  const sentView = (
    <div style={{ textAlign: 'center', padding: '16px 0' }}>
      <div style={{ fontSize: 48, marginBottom: 10 }}>📧</div>
      <h2 style={{ marginTop: 0 }}>檢查你嘅電郵</h2>
      <p style={{ color: 'var(--muted)' }}>
        我哋已經寄咗確認／登入連結到 <b>{email}</b>。<br />
        開啟連結就會自動登入（連結 1 小時內有效）。
      </p>
      <p style={{ fontSize: 13, color: 'var(--muted)' }}>
        用 App 收郵件的話，直接撳連結就會自動返入 App 登入。<br />
        如果彈去咗瀏覽器，請用「分享／開啟方式 → 毛轉轉」開啟連結。
      </p>
      <p style={{ fontSize: 13, color: 'var(--muted)' }}>
        {cooldown > 0
          ? `收到連結前唔好再撳 — ${cooldown} 秒後先可以重新寄。`
          : '收唔到？檢查吓垃圾郵件，或者用另一個電郵。'}
      </p>
      <button className="btn btn-outline" onClick={() => switchMode('login')} style={{ marginTop: 8 }}>返回登入</button>
    </div>
  )

  return (
    <div className="form-card">
      {mode === 'sent' ? sentView : (
        <>
          <div className="auth-tabs">
            <button type="button" className={mode === 'login' || mode === 'magic' ? 'active' : ''}
              onClick={() => switchMode('login')}>登入</button>
            <button type="button" className={mode === 'register' ? 'active' : ''}
              onClick={() => switchMode('register')}>註冊</button>
          </div>

          <h2 style={{ marginTop: 16 }}>
            {mode === 'register' ? '建立帳號' : mode === 'magic' ? '📧 電郵無密碼登入' : '🔐 電郵密碼登入'}
          </h2>
          <p style={{ color: 'var(--muted)', marginTop: 0 }}>
            {mode === 'register'
              ? '幾十秒搞掂，之後刊登、成交、評價都用到。'
              : mode === 'magic'
              ? '輸入電郵，我哋寄一條登入連結你 — 唔使記密碼。'
              : '用電郵同密碼登入，唔使等電郵。'}
          </p>
          {msg && <div className={`form-msg ${msgKind}`}>{msg}</div>}

          {mode === 'register' ? (
            <form onSubmit={signUp}>
              <div className="field">
                <label>顯示名稱</label>
                <input required value={name} onChange={(e) => setName(e.target.value)}
                  maxLength={40} placeholder="例如：毛孩之家" />
              </div>
              <div className="field">
                <label>電郵地址</label>
                <input type="email" required value={email}
                  onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
              <div className="field">
                <label>密碼 <span style={{ color: 'var(--muted)', fontWeight: 400 }}>（至少 6 位）</span></label>
                <input type="password" required minLength={6} value={password}
                  onChange={(e) => setPassword(e.target.value)} placeholder="設定一個密碼" />
              </div>
              <button type="submit" className="btn btn-lg btn-block" disabled={busy}>
                {busy ? '註冊中…' : '註冊並登入'}
              </button>
            </form>
          ) : mode === 'magic' ? (
            <form onSubmit={sendMagicLink}>
              <div className="field">
                <label>電郵地址</label>
                <input type="email" required value={email}
                  onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
              <button type="submit" className="btn btn-lg btn-block" disabled={busy || cooldown > 0}>
                {busy ? '寄送中…' : cooldown > 0 ? `請等 ${cooldown} 秒再寄` : '寄送登入連結'}
              </button>
            </form>
          ) : (
            <form onSubmit={signIn}>
              <div className="field">
                <label>電郵地址</label>
                <input type="email" required value={email}
                  onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
              <div className="field">
                <label>密碼</label>
                <input type="password" required value={password}
                  onChange={(e) => setPassword(e.target.value)} placeholder="你的密碼" />
              </div>
              <button type="submit" className="btn btn-lg btn-block" disabled={busy}>
                {busy ? '登入中…' : '登入'}
              </button>
            </form>
          )}

          <div className="auth-links">
            {mode === 'login' && (
              <>
                <button type="button" onClick={() => switchMode('magic')}>用電郵連結登入（忘記密碼也可用）</button>
              </>
            )}
            {mode === 'magic' && (
              <button type="button" onClick={() => switchMode('login')}>改回用密碼登入</button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '22px 0', color: 'var(--muted)', fontSize: 13 }}>
            <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            或者
            <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          </div>

          <button className="btn btn-outline btn-block btn-lg" onClick={google} disabled={googleBusy}>
            {googleBusy ? '連接中…' : '🔵 用 Google 登入'}
          </button>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 10, marginBottom: 0 }}>
            Google 登入需管理員先在 Supabase 啟用 Provider。未啟用前請用上面的電郵註冊／登入。
          </p>
        </>
      )}
    </div>
  )
}

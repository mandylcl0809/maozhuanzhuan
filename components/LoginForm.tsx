'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn, signUp } from '@/app/actions/auth'

type Mode = 'login' | 'register'

export default function LoginForm() {
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [msgKind, setMsgKind] = useState<'err' | 'ok'>('err')
  const router = useRouter()

  function switchMode(m: Mode) {
    setMode(m)
    setMsg('')
    setPassword('')
  }

  function done() {
    router.replace('/')
    router.refresh()
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    if (mode === 'register' && password.length < 6) {
      setMsgKind('err')
      setMsg('密碼至少 6 位。')
      return
    }
    setBusy(true)
    setMsg('')

    const res = mode === 'login'
      ? await signIn({ email: email.trim(), password })
      : await signUp({ email: email.trim(), password, display_name: name.trim() })

    setBusy(false)
    if (!res.ok) {
      setMsgKind('err')
      setMsg(res.error || '操作失敗，請稍後再試')
      return
    }
    setMsgKind('ok')
    setMsg(mode === 'login' ? '登入成功，正在返回…' : '註冊成功，正在返回…')
    done()
  }

  return (
    <div className="form-card">
      <div className="auth-tabs">
        <button type="button" className={mode === 'login' ? 'active' : ''}
          onClick={() => switchMode('login')}>登入</button>
        <button type="button" className={mode === 'register' ? 'active' : ''}
          onClick={() => switchMode('register')}>註冊</button>
      </div>

      <h2 style={{ marginTop: 16 }}>
        {mode === 'register' ? '建立帳號' : '🔐 電郵密碼登入'}
      </h2>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>
        {mode === 'register'
          ? '幾十秒搞掂，之後刊登、成交、評價都用到。'
          : '用電郵同密碼登入，唔使等電郵。'}
      </p>
      {msg && <div className={`form-msg ${msgKind}`}>{msg}</div>}

      <form onSubmit={handleSubmit}>
        {mode === 'register' && (
          <div className="field">
            <label>顯示名稱</label>
            <input required value={name} onChange={(e) => setName(e.target.value)}
              maxLength={40} placeholder="例如：毛孩之家" />
          </div>
        )}
        <div className="field">
          <label>電郵地址</label>
          <input type="email" required value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </div>
        <div className="field">
          <label>密碼 <span style={{ color: 'var(--muted)', fontWeight: 400 }}>（至少 6 位）</span></label>
          <input type="password" required minLength={6} value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'register' ? '設定一個密碼' : '你的密碼'} />
        </div>
        <button type="submit" className="btn btn-lg btn-block" disabled={busy}>
          {busy ? (mode === 'login' ? '登入中…' : '註冊中…') : (mode === 'login' ? '登入' : '註冊並登入')}
        </button>
      </form>
    </div>
  )
}

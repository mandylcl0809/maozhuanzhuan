'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function AuthButton({ email }: { email: string | null }) {
  const [busy, setBusy] = useState(false)

  async function signIn() {
    setBusy(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${location.origin}/auth/callback` }
    })
    if (error) { alert('登入失敗：' + error.message); setBusy(false) }
  }

  async function signOut() {
    setBusy(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    location.reload()
  }

  if (!email) {
    return (
      <button className="btn btn-outline" onClick={signIn} disabled={busy}>
        {busy ? '登入中…' : '登入'}
      </button>
    )
  }

  const initial = email.charAt(0).toUpperCase()
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span className="avatar" title={email}>{initial}</span>
      <button className="btn btn-outline" onClick={signOut} disabled={busy} style={{ padding: '8px 13px' }}>
        登出
      </button>
    </div>
  )
}

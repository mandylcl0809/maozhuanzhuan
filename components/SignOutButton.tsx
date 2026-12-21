'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function SignOutButton() {
  const [busy, setBusy] = useState(false)

  async function signOut() {
    setBusy(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    location.href = '/'
  }

  return (
    <button className="btn btn-outline" onClick={signOut} disabled={busy}>
      {busy ? '登出中…' : '登出'}
    </button>
  )
}

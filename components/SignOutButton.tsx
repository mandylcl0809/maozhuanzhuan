'use client'

import { useState } from 'react'
import { signOut } from '@/app/actions/auth'

export default function SignOutButton() {
  const [busy, setBusy] = useState(false)

  async function doSignOut() {
    setBusy(true)
    await signOut()
  }

  return (
    <button className="btn btn-outline" onClick={doSignOut} disabled={busy}>
      {busy ? '登出中…' : '登出'}
    </button>
  )
}

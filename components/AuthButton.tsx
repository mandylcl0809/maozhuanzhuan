'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import AvatarImage from './AvatarImage'

export default function AuthButton({ email, userId, avatarUrl }: {
  email: string | null
  userId: string | null
  avatarUrl: string | null
}) {
  const [busy, setBusy] = useState(false)

  async function signOut() {
    setBusy(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    location.reload()
  }

  if (!email) {
    return <Link href="/login" className="btn btn-outline">登入</Link>
  }

  const initial = email.charAt(0).toUpperCase()
  const profileHref = userId ? `/users/${userId}` : '/mine'

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      {avatarUrl ? (
        <>
          <AvatarImage src={avatarUrl} name={email} className="avatar" />
          <Link href={profileHref} className="header-profile-link">我的資料</Link>
        </>
      ) : (
        <Link href={profileHref} className="avatar-link" title="我的用戶資料">
          <span className="avatar">{initial}</span>
        </Link>
      )}
      <button className="btn btn-outline" onClick={signOut} disabled={busy} style={{ padding: '8px 13px' }}>
        登出
      </button>
    </div>
  )
}

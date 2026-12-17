'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { updateProfile } from '@/app/actions/profile'
import { DISTRICTS } from '@/lib/types'

export default function ProfileEditForm({ initial }: {
  initial: { display_name: string; whatsapp: string; wechat_id: string; district: string; bio: string }
}) {
  const [pending, startTransition] = useTransition()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const router = useRouter()

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    startTransition(async () => {
      const res = await updateProfile({
        display_name: String(form.get('display_name') || ''),
        whatsapp: String(form.get('whatsapp') || ''),
        wechat_id: String(form.get('wechat_id') || ''),
        district: String(form.get('district') || ''),
        bio: String(form.get('bio') || ''),
      })
      setMsg({ ok: res.ok, text: res.ok ? (res.message || '已更新') : (res.error || '失敗') })
      if (res.ok) router.refresh()
    })
  }

  return (
    <form className="profile-edit" onSubmit={submit}>
      <h3>✏️ 編輯我嘅資料</h3>
      <div className="field-row">
        <div className="field">
          <label>顯示名稱</label>
          <input name="display_name" required minLength={1} maxLength={40}
            defaultValue={initial.display_name} />
        </div>
        <div className="field">
          <label>WhatsApp 號碼（8 位數字，刊登時自動帶入）</label>
          <input name="whatsapp" type="tel" inputMode="numeric" pattern="[0-9\s]{0,11}"
            placeholder="91234567（保障私隱可留空）"
            defaultValue={initial.whatsapp} />
        </div>
      </div>
      <div className="field">
        <label>WeChat ID（刊登時自動帶入；微信號唔會公開俾其他人睇）</label>
        <input name="wechat_id" maxLength={60} placeholder="例如：pet_lover_hk"
          defaultValue={initial.wechat_id} />
      </div>
      <div className="field-row">
        <div className="field">
          <label>面交地區</label>
          <select name="district" defaultValue={initial.district}>
            <option value="">未設定</option>
            {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <div className="field">
          <label>簡介</label>
          <input name="bio" maxLength={200} placeholder="簡單介紹自己（選填）"
            defaultValue={initial.bio} />
        </div>
      </div>
      <button type="submit" className="btn" disabled={pending}>
        {pending ? '儲存中…' : '儲存資料'}
      </button>
      {msg && <div className={`form-msg ${msg.ok ? 'ok' : 'err'}`} style={{ marginTop: 10, marginBottom: 0 }}>{msg.text}</div>}
    </form>
  )
}

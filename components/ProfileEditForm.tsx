'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { updateProfile } from '@/app/actions/profile'
import { DISTRICTS } from '@/lib/types'
import AvatarCropper from './AvatarCropper'

export default function ProfileEditForm({ initial }: {
  initial: { display_name: string; whatsapp: string; wechat_id: string; district: string; bio: string; avatar_url: string | null }
}) {
  const [pending, startTransition] = useTransition()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [avatarUrl, setAvatarUrl] = useState(initial.avatar_url || '')
  const [uploading, setUploading] = useState(false)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const router = useRouter()

  function onAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setMsg({ ok: false, text: '請選擇圖片檔' })
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setMsg({ ok: false, text: '頭像不可超過 5MB' })
      return
    }
    setMsg(null)
    setPendingFile(file)   // 先入裁剪介面，確認後先上傳
  }

  async function onCropped(cropped: File) {
    setPendingFile(null)
    setUploading(true)
    setMsg(null)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('請先登入')
      const path = `${user.id}/avatar-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`
      const { error } = await supabase.storage.from('listing-images').upload(path, cropped, { upsert: false })
      if (error) throw error
      const { data } = supabase.storage.from('listing-images').getPublicUrl(path)
      setAvatarUrl(data.publicUrl)
    } catch (err: any) {
      setMsg({ ok: false, text: err?.message || '頭像上傳失敗' })
    } finally {
      setUploading(false)
    }
  }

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
        avatar_url: String(form.get('avatar_url') || ''),
      })
      setMsg({ ok: res.ok, text: res.ok ? (res.message || '已更新') : (res.error || '失敗') })
      if (res.ok) router.refresh()
    })
  }

  return (
    <form className="profile-edit" onSubmit={submit}>
      <h3>✏️ 編輯我嘅資料</h3>

      <div className="field avatar-edit">
        <label>頭像（選擇相片後可直接縮放、拖動裁剪）</label>
        <div className="avatar-edit-row">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="頭像預覽" className="avatar avatar-preview" />
          ) : (
            <span className="avatar avatar-preview">{(initial.display_name || '毛')[0]}</span>
          )}
          <label className="btn btn-outline avatar-upload-btn">
            {uploading ? '上傳中…' : '選擇相片'}
            <input type="file" accept="image/*" hidden onChange={onAvatar} disabled={uploading} />
          </label>
          {avatarUrl && (
            <button type="button" className="btn btn-outline" onClick={() => setAvatarUrl('')}>移除</button>
          )}
        </div>
        <input type="hidden" name="avatar_url" value={avatarUrl} />
      </div>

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
      <button type="submit" className="btn" disabled={pending || uploading}>
        {pending ? '儲存中…' : '儲存資料'}
      </button>
      {msg && <div className={`form-msg ${msg.ok ? 'ok' : 'err'}`} style={{ marginTop: 10, marginBottom: 0 }}>{msg.text}</div>}

      {pendingFile && (
        <AvatarCropper file={pendingFile}
          onCancel={() => setPendingFile(null)}
          onDone={onCropped} />
      )}
    </form>
  )
}

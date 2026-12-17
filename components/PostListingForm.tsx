'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { createListing } from '@/app/actions/create-listing'
import { matchedWords } from '@/lib/moderation'
import { DISTRICTS } from '@/lib/types'
import type { PetType, Condition, Category } from '@/lib/types'

const MAX_IMAGES = 4

export default function PostListingForm({ signedIn, defaultWhatsapp, defaultWechatId, defaultDistrict, profileId }: {
  signedIn: boolean
  defaultWhatsapp: string
  defaultWechatId: string
  defaultDistrict: string
  profileId: string
}) {
  const router = useRouter()
  const [files, setFiles] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const hits = matchedWords(title, desc)

  function onPick(picked: FileList | null) {
    if (!picked) return
    const images = Array.from(picked).filter((f) => f.type.startsWith('image/'))
    const next = [...files, ...images].slice(0, MAX_IMAGES)
    setFiles(next)
    setPreviews(next.map((f) => URL.createObjectURL(f)))
  }

  function removeAt(i: number) {
    setFiles(files.filter((_, j) => j !== i))
    setPreviews(previews.filter((_, j) => j !== i))
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    // 關鍵：一定要喺任何 await 之前讀表單，否則 e.currentTarget 會變 null
    const formEl = e.currentTarget
    const form = new FormData(formEl)
    const payload = {
      title: String(form.get('title') || ''),
      description: String(form.get('description') || ''),
      price: Number(form.get('price')),
      pet_type: String(form.get('pet_type')) as PetType,
      category: String(form.get('category')) as Category,
      condition: String(form.get('condition')) as Condition,
      district: String(form.get('district')),
      whatsapp: String(form.get('whatsapp') || '').replace(/\D/g, ''),
      wechat_id: String(form.get('wechat_id') || '').trim()
    }

    if (!payload.whatsapp && !payload.wechat_id) {
      setMsg({ ok: false, text: '請填寫 WhatsApp 號碼或 WeChat ID（最少一個）' })
      return
    }

    setBusy(true)
    setMsg(null)

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setMsg({ ok: false, text: '請先登入' })
      setBusy(false)
      return
    }

    // 上傳圖片到 Storage（Frontend client 帶 session，過到 RLS）
    const uploadedPaths: string[] = []
    const urls: string[] = []
    try {
      for (const file of files) {
        const safe = file.name.replace(/[^\w.\-]/g, '_')
        const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safe}`
        const { error } = await supabase.storage
          .from('listing-images')
          .upload(path, file, { upsert: false })
        if (error) throw error
        uploadedPaths.push(path)
        const { data } = supabase.storage.from('listing-images').getPublicUrl(path)
        urls.push(data.publicUrl)
      }

      const res = await createListing({ ...payload, images: urls })

      if (!res.ok) {
        // 失敗：清掉已上傳嘅 orphan 圖片
        if (uploadedPaths.length) await supabase.storage.from('listing-images').remove(uploadedPaths)
        setMsg({ ok: false, text: res.error || '刊登失敗' })
        setBusy(false)
        return
      }

      const statusNote = res.status === 'pending'
        ? '（含敏感詞，已轉待審，唔會即時出現在列表）'
        : '（已上架，返回列表可見）'
      setMsg({ ok: true, text: (res.message || '刊登成功') + ' ' + statusNote })
      setBusy(false)
      formEl.reset()
      setTitle(''); setDesc(''); setFiles([]); setPreviews([])
      setTimeout(() => router.push('/'), 3500)
    } catch (err: any) {
      if (uploadedPaths.length) await supabase.storage.from('listing-images').remove(uploadedPaths)
      setMsg({ ok: false, text: err?.message || '發生錯誤' })
      setBusy(false)
    }
  }

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <div className="legal-banner">
        <b>⚠️ 法規提示：</b>本平台只容許寵物「用品」交易。嚴禁活體買賣、認養配對或任何形式的動物轉讓（香港第 139B 章）。
        涉及活體關鍵字嘅刊登會自動轉為待審。
      </div>

      {!signedIn && (
        <div className="form-msg err">請先按右上角「登入」再刊登。</div>
      )}

      {msg && <div className={`form-msg ${msg.ok ? 'ok' : 'err'}`}>{msg.text}</div>}

      <div className="field">
        <label>物品照片（最多 {MAX_IMAGES} 張）</label>
        <label className="upload-zone" htmlFor="photos">
          📷 點擊選擇照片（可選，最多 {MAX_IMAGES} 張）
        </label>
        <input id="photos" type="file" accept="image/*" multiple hidden
          onChange={(e) => onPick(e.target.files)} />
        {previews.length > 0 && (
          <div className="previews">
            {previews.map((src, i) => (
              <div className="preview" key={i}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`preview-${i}`} />
                <button type="button" className="rm" onClick={() => removeAt(i)} aria-label="移除">✕</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="field">
        <label>標題 <span className="req">*</span></label>
        <input name="title" required minLength={3} maxLength={80}
          placeholder="例：IKEA 大型狗籠 九成新"
          value={title} onChange={(e) => setTitle(e.target.value)} />
        {hits.length > 0 && (
          <p className="warn-word">⚠️ 偵測到敏感詞：{hits.join('、')} — 刊登後會轉為待審</p>
        )}
      </div>

      <div className="field-row">
        <div className="field">
          <label>分類 <span className="req">*</span></label>
          <select name="category">
            {(['用品', '食品', '玩具', '出行', '家居'] as Category[]).map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="field">
          <label>適用毛孩 <span className="req">*</span></label>
          <select name="pet_type">
            <option value="dog">狗</option>
            <option value="cat">貓</option>
            <option value="small">小寵</option>
          </select>
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label>面交地區 <span className="req">*</span></label>
          <select name="district" defaultValue={defaultDistrict || undefined}>
            {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <div className="field">
          <label>價格 (HK$) <span className="req">*</span></label>
          <input name="price" type="number" min="0" max="1000000" required placeholder="450" />
        </div>
      </div>

      <div className="field">
        <label>物品状况 <span className="req">*</span></label>
        <select name="condition">
          <option value="new">全新</option>
          <option value="like_new">九成新</option>
          <option value="good">二手良好</option>
        </select>
      </div>

      <div className="field">
        <label>描述</label>
        <textarea name="description" maxLength={1000} placeholder="物品狀況、使用多久、面交地點等"
          value={desc} onChange={(e) => setDesc(e.target.value)} />
      </div>

      <div className="field">
        <label>聯絡方式（WhatsApp 或 WeChat ID 最少填一個）</label>
        {defaultWhatsapp ? (
          <>
            <div className="phone-prefill">
              <span>📱 WhatsApp 已用預設號碼：<b>{defaultWhatsapp}</b></span>
              <Link href={`/users/${profileId}`}>更改</Link>
            </div>
            <input type="hidden" name="whatsapp" value={defaultWhatsapp} />
          </>
        ) : (
          <input name="whatsapp" type="tel" inputMode="numeric" placeholder="91234567（8 位數字）" />
        )}
      </div>

      <div className="field">
        <label>WeChat ID（選填，買家用微信聯絡你）</label>
        <input name="wechat_id" maxLength={60} placeholder="例如：pet_lover_hk"
          defaultValue={defaultWechatId} />
        <p className="field-hint">
          可以喺<Link href={`/users/${profileId}`}>用戶資料</Link>設定預設 WhatsApp 同 WeChat ID，日後刊登唔使再填。
        </p>
      </div>

      <button type="submit" className="btn btn-lg btn-block" disabled={busy || !signedIn}>
        {busy ? '提交中…' : '刊登物品'}
      </button>
    </form>
  )
}

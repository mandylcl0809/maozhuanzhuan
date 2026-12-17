'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type ProfileResult = { ok: boolean; error?: string; message?: string }

// 更新自己嘅公開資料（/whatsapp 用作刊登時嘅預設聯絡號碼）
export async function updateProfile(input: {
  display_name: string
  whatsapp: string
  wechat_id: string
  district: string
  bio: string
  avatar_url?: string | null
}): Promise<ProfileResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: '請先登入' }

  const display_name = (input.display_name || '').trim()
  if (display_name.length < 1 || display_name.length > 40)
    return { ok: false, error: '顯示名稱要喺 1 至 40 字之間' }

  const phone = (input.whatsapp || '').replace(/\D/g, '')
  if (phone && !/^\d{8}$/.test(phone))
    return { ok: false, error: 'WhatsApp 號碼要係 8 位數字' }

  const wechat = (input.wechat_id || '').trim()
  if (wechat && (wechat.length < 4 || wechat.length > 60))
    return { ok: false, error: 'WeChat ID 要 4 至 60 字' }

  const avatar = (input.avatar_url || '').trim()
  if (avatar && !/^https?:\/\//.test(avatar))
    return { ok: false, error: '頭像網址不正確' }

  const district = (input.district || '').trim() || null
  const bio = (input.bio || '').trim().slice(0, 200) || null

  const { error } = await supabase
    .from('profiles')
    .update({ display_name, whatsapp: phone || null, wechat_id: wechat || null,
      district, bio, avatar_url: avatar || null })
    .eq('id', user.id)

  if (error) return { ok: false, error: error.message }

  revalidatePath(`/users/${user.id}`)
  revalidatePath('/post')
  revalidatePath('/mine')
  return { ok: true, message: '個人資料已更新，刊登時會自動使用新號碼' }
}

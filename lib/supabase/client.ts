import { createBrowserClient } from '@supabase/ssr'

// 相容新舊 key 名：新版 Supabase 用 PUBLISHABLE_KEY，舊版用 ANON_KEY
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!

export function createClient() {
  return createBrowserClient(url, key)
}

export async function getPublicUrl(path: string): Promise<string> {
  const { data } = createClient()
    .storage.from('listing-images')
    .getPublicUrl(path)
  return data.publicUrl
}

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// 相容新舊 key 名
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    supabaseUrl,
    supabaseKey,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
}

// 由資料取得 seller 公開資料（RLS 已授權 anon select profiles）
export async function getSellers(ids: string[]) {
  if (ids.length === 0) return new Map<string, { display_name: string; avatar_url: string | null; is_verified: boolean; rating_avg: number; rating_count: number }>()
  const supabase = await createClient()
  const { data } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, is_verified, rating_avg, rating_count')
    .in('id', ids)
  return new Map((data || []).map((p) => [p.id, p]))
}

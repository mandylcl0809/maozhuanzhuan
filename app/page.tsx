import { createClient } from '../lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const supabase = await createClient()
  const { data, error } = await supabase.from('listings').select('id, title')
  return <pre>{JSON.stringify({ count: data?.length, error }, null, 2)}</pre>
}

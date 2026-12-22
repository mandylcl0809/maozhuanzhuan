import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { getCurrentUser } from '@/lib/auth'

export const runtime = 'nodejs'

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads')

// 允許的圖片類型與最大尺寸（5MB）
const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}
const MAX_BYTES = 5 * 1024 * 1024

/** 上傳圖片到本機磁碟，取代 Supabase Storage。回傳可公開存取的 URL。 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: '請先登入' }, { status: 401 })

  try {
    const form = await req.formData()
    const file = form.get('file')
    if (!(file instanceof File)) return NextResponse.json({ error: '沒有檔案' }, { status: 400 })

    const ext = ALLOWED[file.type]
    if (!ext) return NextResponse.json({ error: '只支援 JPG / PNG / WebP / GIF' }, { status: 400 })
    if (file.size > MAX_BYTES) return NextResponse.json({ error: '圖片不可超過 5MB' }, { status: 400 })

    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    const dir = path.join(UPLOAD_DIR, user.id)
    await mkdir(dir, { recursive: true })
    const buf = Buffer.from(await file.arrayBuffer())
    await writeFile(path.join(dir, safeName), buf)

    const url = `/uploads/${user.id}/${safeName}`
    return NextResponse.json({ url, path: `${user.id}/${safeName}` })
  } catch (err) {
    console.error('[upload] 失敗:', err)
    return NextResponse.json({ error: '上傳失敗' }, { status: 500 })
  }
}

/** 刪除圖片（刊登失敗時清理 orphan） */
export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: '請先登入' }, { status: 401 })
  try {
    const { paths } = (await req.json()) as { paths: string[] }
    const { unlink } = await import('node:fs/promises')
    for (const p of paths || []) {
      // 只允許刪除自己目錄下的檔案，防路徑遍歷
      if (!p.startsWith(`${user.id}/`) || p.includes('..')) continue
      try { await unlink(path.join(UPLOAD_DIR, p)) } catch { /* 忽略不存在 */ }
    }
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: '刪除失敗' }, { status: 500 })
  }
}

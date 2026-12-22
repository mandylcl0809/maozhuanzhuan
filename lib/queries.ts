import 'server-only'
import type { ExecuteValues } from 'mysql2/promise'
import { query, queryOne } from '@/lib/db'
import type { Listing } from '@/lib/types'

type ListingRow = Omit<Listing, 'images'> & { images: string | null }

function toListing(row: ListingRow): Listing {
  let images: string[] | null = null
  if (row.images) {
    try {
      const parsed = JSON.parse(row.images)
      images = Array.isArray(parsed) ? parsed : null
    } catch {
      images = null
    }
  }
  return { ...row, images }
}

export type ListingFilters = {
  q?: string
  pet?: string
  cat?: string
  dist?: string
  cond?: string
  sort?: string
  page?: string
}

const PAGE_SIZE = 16
const DISTRICTS = ['中西區','灣仔區','東區','南區','油尖旺區','深水埗區','九龍城區','黃大仙區','觀塘區','葵青區','荃灣區','屯門區','元朗區','北區','大埔區','沙田區','西貢區','離島區']

/** 首頁／搜尋頁共用的物品查詢 + 分頁 */
export async function searchListings(filters: ListingFilters): Promise<{
  listings: Listing[]
  total: number
  error: boolean
}> {
  const where: string[] = ['status = ?']
  const params: ExecuteValues[] = ['active']

  if (filters.pet && ['dog', 'cat', 'small'].includes(filters.pet)) {
    where.push('pet_type = ?')
    params.push(filters.pet)
  }
  if (filters.cat && ['用品', '食品', '玩具', '出行', '家居'].includes(filters.cat)) {
    where.push('category = ?')
    params.push(filters.cat)
  }
  if (filters.dist && DISTRICTS.includes(filters.dist)) {
    where.push('district = ?')
    params.push(filters.dist)
  }
  if (filters.cond && ['new', 'like_new', 'good'].includes(filters.cond)) {
    where.push('condition = ?')
    params.push(filters.cond)
  }
  if (filters.q) {
    const kw = filters.q.replace(/[%,.()]/g, ' ').trim()
    if (kw) {
      where.push('(title LIKE ? OR description LIKE ?)')
      params.push(`%${kw}%`, `%${kw}%`)
    }
  }

  const whereSql = where.join(' AND ')
  const sortCol = filters.sort === 'price_asc' || filters.sort === 'price_desc' ? 'price' : 'created_at'
  const asc = filters.sort === 'price_asc'
  const page = Math.max(1, Number(filters.page) || 1)
  const offset = (page - 1) * PAGE_SIZE

  try {
    const [countRow] = await query<{ total: number } & Record<string, unknown>>(
      `SELECT COUNT(*) AS total FROM listings WHERE ${whereSql}`, params
    )
    const rows = await query<ListingRow>(
      `SELECT * FROM listings WHERE ${whereSql}
       ORDER BY ${sortCol} ${asc ? 'ASC' : 'DESC'}, id DESC LIMIT ? OFFSET ?`,
      [...params, PAGE_SIZE, offset]
    )
    return {
      listings: rows.map(toListing),
      total: Number(countRow?.total) || 0,
      error: false,
    }
  } catch (err) {
    console.error('[searchListings] 失敗:', err)
    return { listings: [], total: 0, error: true }
  }
}

/** 單件物品詳情 */
export async function getListing(id: string): Promise<Listing | null> {
  const row = await queryOne<ListingRow>(
    `SELECT * FROM listings WHERE id = ? AND status IN ('active','sold') LIMIT 1`,
    [id]
  )
  return row ? toListing(row) : null
}

export { PAGE_SIZE }

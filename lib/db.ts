import mysql, { type RowDataPacket, type ResultSetHeader, type ExecuteValues } from 'mysql2/promise'

// 資料庫連線池：整個process共用一個 pool，連線按需建立
type Pool = ReturnType<typeof mysql.createPool>

const globalForDb = globalThis as unknown as { __mzzPool?: Pool }

function getPool(): Pool {
  if (!globalForDb.__mzzPool) {
    globalForDb.__mzzPool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'maozhuanzhuan',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'maozhuanzhuan',
      charset: 'utf8mb4',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      dateStrings: true, // DATETIME 直接回 ISO-like 字串，避免時區差
    })
  }
  return globalForDb.__mzzPool
}

/** 執行 SELECT，回傳資料列陣列 */
export async function query<T = RowDataPacket>(sql: string, params: ExecuteValues[] = []): Promise<T[]> {
  const [rows] = await getPool().execute(sql, params)
  return rows as T[]
}

/** 執行 SELECT，只回傳第一列 */
export async function queryOne<T = RowDataPacket>(sql: string, params: ExecuteValues[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params)
  return rows[0] ?? null
}

/** 執行 INSERT / UPDATE / DELETE，回傳 ResultSetHeader */
export async function execute(sql: string, params: ExecuteValues[] = []): Promise<ResultSetHeader> {
  const [result] = await getPool().execute(sql, params)
  return result as ResultSetHeader
}

/** 產生 UUID（取代 Supabase 自動產生的 id） */
export function newId(): string {
  return crypto.randomUUID()
}

// ---------- 共用 Row 型別 ----------
export type SellerRow = {
  id: string
  display_name: string
  avatar_url: string | null
  is_verified: number
  rating_avg: number | string
  rating_count: number
}

export type SellerPublic = {
  display_name: string
  avatar_url: string | null
  is_verified: boolean
  rating_avg: number
  rating_count: number
}

/** 取多位卖家公開資料，回傳 Map（對應原 lib/supabase/server.ts 的 getSellers） */
export async function getSellers(ids: string[]): Promise<Map<string, SellerPublic>> {
  const map = new Map<string, SellerPublic>()
  if (ids.length === 0) return map
  const uniq = [...new Set(ids)]
  const placeholders = uniq.map(() => '?').join(',')
  const rows = await query<SellerRow & RowDataPacket>(
    `SELECT id, display_name, avatar_url, is_verified, rating_avg, rating_count
     FROM profiles WHERE id IN (${placeholders})`,
    uniq
  )
  for (const r of rows) {
    map.set(r.id, {
      display_name: r.display_name,
      avatar_url: r.avatar_url,
      is_verified: !!r.is_verified,
      rating_avg: Number(r.rating_avg) || 0,
      rating_count: Number(r.rating_count) || 0,
    })
  }
  return map
}

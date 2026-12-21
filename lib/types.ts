export type PetType = 'dog' | 'cat' | 'small'
export type Condition = 'new' | 'like_new' | 'good'
export type Category = '用品' | '食品' | '玩具' | '出行' | '家居'

export type Listing = {
  id: string
  seller_id: string
  buyer_id: string | null
  title: string
  description: string | null
  price: number
  pet_type: PetType
  category: Category
  condition: Condition
  district: string
  images: string[] | null
  whatsapp: string | null
  wechat_id: string | null
  status: string
  view_count: number
  created_at: string
}

export type Seller = {
  display_name: string
  avatar_url: string | null
  is_verified: boolean
  rating_avg: number
  rating_count: number
}

export type ReviewDirection = 'buyer_to_seller' | 'seller_to_buyer'

export const PET_LABEL: Record<PetType, string> = {
  dog: '狗', cat: '貓', small: '小寵'
}

export const CONDITION_LABEL: Record<Condition, string> = {
  new: '全新', like_new: '九成新', good: '二手良好'
}

export const DISTRICTS = [
  '中西區', '灣仔區', '東區', '南區', '油尖旺區', '深水埗區',
  '九龍城區', '黃大仙區', '觀塘區', '葵青區', '荃灣區', '屯門區',
  '元朗區', '北區', '大埔區', '沙田區', '西貢區', '離島區'
]

export function fmtPrice(n: number) {
  return 'HK$' + n.toLocaleString('en-US')
}

export function fmtDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('zh-HK', { year: 'numeric', month: 'short', day: 'numeric' })
}

/** 卡片用相對時間文字（由刊登日到而家） */
export function fmtRelativeDate(iso: string) {
  const days = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000))
  if (days < 7) return '7日內'
  if (days < 14) return '1星期前'
  if (days < 21) return '2星期前'
  if (days < 30) return '3星期前'
  if (days < 90) return '1個月前'
  if (days < 180) return '3個月前'
  if (days < 270) return '半年前'
  if (days < 365) return '9個月前'
  return '1年前'
}

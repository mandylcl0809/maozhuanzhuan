// 命中任何一個詞就轉待審，唔出現在公開列表
export const BLOCKED_WORDS = [
  '幼犬', '狗仔', '送狗', '送養', '領養費',
  '繁殖', '單次許可證', '認養', '免費送', '領養'
]

function norm(s: string) {
  return s.toLowerCase().replace(/\s+/g, '')
}

export function needsReview(title: string, description: string): boolean {
  const text = norm((title || '') + ' ' + (description || ''))
  return BLOCKED_WORDS.some((w) => text.includes(norm(w)))
}

export function matchedWords(title: string, description: string): string[] {
  const text = norm((title || '') + ' ' + (description || ''))
  return BLOCKED_WORDS.filter((w) => text.includes(norm(w)))
}

import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '毛轉轉 — 香港寵物二手市集',
    short_name: '毛轉轉',
    description: '香港寵物用品二手買賣平台，面交交易， WhatsApp / WeChat 聯絡。',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#fff9f5',
    theme_color: '#f16b4b',
    lang: 'zh-HK',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}

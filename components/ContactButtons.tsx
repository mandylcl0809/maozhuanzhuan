'use client'

import { useState } from 'react'

export default function ContactButtons({ whatsapp, wechatId, title }: {
  whatsapp: string | null
  wechatId: string | null
  title: string
}) {
  const [copied, setCopied] = useState(false)

  function openWhatsApp() {
    const clean = (whatsapp || '').replace(/\D/g, '')
    const text = encodeURIComponent(`你好，我對「${title}」有興趣，請問仲喺唔喺？`)
    window.open(`https://wa.me/852${clean}?text=${text}`, '_blank', 'noopener,noreferrer')
  }

  async function copyWechat() {
    if (!wechatId) return
    try {
      await navigator.clipboard.writeText(wechatId)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  if (!whatsapp && !wechatId) {
    return <div className="sold-banner">卖家未提供聯絡方式</div>
  }

  return (
    <div className="contact-buttons">
      {whatsapp && (
        <button className="btn whatsapp-btn btn-lg btn-block" onClick={openWhatsApp}>
          💬 WhatsApp 洽談
        </button>
      )}
      {wechatId && (
        <div className="wechat-contact">
          <div className="wechat-id">
            <span>微信號</span>
            <b>{wechatId}</b>
          </div>
          <button className="btn btn-outline" onClick={copyWechat}>
            {copied ? '✓ 已複製' : '複製微信號'}
          </button>
        </div>
      )}
      {wechatId && (
        <p className="contact-hint">微信冇可靠嘅網頁直開對話連結，複製微信號後喺微信搜尋加入就可以。</p>
      )}
    </div>
  )
}

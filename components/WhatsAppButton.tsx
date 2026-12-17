'use client'

export default function WhatsAppButton({ phone, title }: { phone: string; title: string }) {
  function open() {
    const clean = phone.replace(/\D/g, '')
    const text = encodeURIComponent(`你好，我對「${title}」有興趣，請問仲喺唔喺？`)
    window.open(`https://wa.me/852${clean}?text=${text}`, '_blank', 'noopener,noreferrer')
  }
  return (
    <button className="btn whatsapp-btn btn-lg btn-block" onClick={open}>
      💬 WhatsApp 洽談
    </button>
  )
}

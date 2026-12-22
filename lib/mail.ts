import 'server-only'
import nodemailer from 'nodemailer'

type MailConfig = {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  from: string
}

function config(): MailConfig | null {
  const host = process.env.SMTP_HOST
  if (!host) return null // 未設定 SMTP 就靜默略過，不阻斷註冊
  const port = Number(process.env.SMTP_PORT || 25)
  return {
    host,
    port,
    secure: port === 465,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || `毛轉轉 <noreply@${host}>`,
  }
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || ''

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}

/** 寄送註冊歡迎信。失敗只記錄、不拋錯，避免影響註冊流程。 */
export async function sendWelcomeMail(email: string, displayName: string): Promise<void> {
  const cfg = config()
  if (!cfg) return
  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined,
      connectionTimeout: 8000,
    })
    await transporter.sendMail({
      from: cfg.from,
      to: email,
      subject: '歡迎加入毛轉轉 🐾',
      text: `${displayName} 你好！\n\n歡迎加入毛轉轉 — 香港寵物二手市集。\n\n現在你可以刊登閒置寵物用品，為牠們搵新主人。\n${SITE_URL}`,
      html: `<div style="font-family:sans-serif;line-height:1.7;max-width:560px">
        <h2>歡迎加入毛轉轉 🐾</h2>
        <p>${escapeHtml(displayName)} 你好！</p>
        <p>歡迎加入毛轉轉 — 香港寵物二手市集。現在你可以刊登閒置寵物用品，為牠們搵新主人。</p>
        <p><a href="${escapeHtml(SITE_URL)}" style="color:#f16b4b">前往毛轉轉</a></p>
        <hr style="border:none;border-top:1px solid #eee;margin-top:24px">
        <p style="color:#999;font-size:12px">本平台只容許寵物用品交易，嚴禁活體買賣。</p>
      </div>`,
    })
  } catch (err) {
    console.error('[mail] 歡迎信寄送失敗（不影響註冊）:', err)
  }
}

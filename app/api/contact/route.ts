import { NextResponse } from 'next/server'
import { takeContactSlot } from '@/lib/contact-limit'

// Contact form → email, sent server-side through Resend's HTTP API (no SDK needed).
// Env: RESEND_API_KEY (required), CONTACT_TO (default info@hiro.co.il),
// CONTACT_FROM (default noreply@hiro.co.il; its domain must be verified in Resend).
const TO = process.env.CONTACT_TO || 'info@hiro.co.il'
const FROM = process.env.CONTACT_FROM || 'HirO אתר <noreply@hiro.co.il>'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const invalid = (field: string, message: string) => NextResponse.json({ code: 'VALIDATION', field, message }, { status: 422 })
const oneLine = (s: string) => s.replace(/[\r\n\t]+/g, ' ').trim()
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export async function POST(req: Request) {
  let data: Record<string, unknown>
  try { data = await req.json() } catch { return NextResponse.json({ message: 'בקשה לא תקינה' }, { status: 400 }) }
  const str = (k: string) => (typeof data[k] === 'string' ? (data[k] as string) : '')

  // Honeypot: bots fill every field. Pretend success so they don't retry.
  if (str('website').trim()) {
    console.warn('contact: honeypot filled, not sent')
    return NextResponse.json({ ok: true })
  }

  const name = oneLine(str('name'))
  const email = oneLine(str('email'))
  const phone = oneLine(str('phone'))
  const message = str('message').trim()

  if (name.length < 2 || name.length > 80) return invalid('name', 'צריך למלא שם')
  if (!EMAIL_RE.test(email) || email.length > 120) return invalid('email', 'כתובת הדוא"ל לא תקינה')
  if (phone && !/^[\d\s+()-]{7,20}$/.test(phone)) return invalid('phone', 'מספר הטלפון לא תקין')
  if (message.length < 2 || message.length > 5000) return invalid('message', 'צריך לכתוב הודעה (עד 5,000 תווים)')

  const key = process.env.RESEND_API_KEY
  if (!key) {
    console.error('contact: RESEND_API_KEY is not set, inquiry not sent')
    return NextResponse.json({ code: 'NOT_CONFIGURED' }, { status: 503 })
  }

  // Vercel writes this header itself, so a visitor cannot fake it
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
  if (!takeContactSlot(ip)) {
    console.warn('contact: hourly limit reached, not sent')
    return NextResponse.json({ code: 'RATE_LIMITED', message: 'נשלחו הרבה פניות. אפשר לנסות שוב בעוד שעה, או לכתוב לנו ישירות למייל.' }, { status: 429 })
  }

  const text = [
    `שם: ${name}`,
    `דוא"ל: ${email}`,
    phone ? `טלפון: ${phone}` : null,
    '',
    'הודעה:',
    message,
    '',
    '—',
    'נשלח מהטופס בעמוד צור קשר ב-hiro.co.il. אפשר להשיב ישירות למייל הזה.',
  ].filter(l => l !== null).join('\n')

  // HTML part so Gmail shows the Hebrew right-to-left; text part stays as the fallback
  const html = `<div dir="rtl" style="text-align:right;font-family:Arial,sans-serif;font-size:15px;line-height:1.6;white-space:pre-wrap">${escapeHtml(text)}</div>`

  let res: Response
  try {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: [TO], reply_to: email, subject: `פנייה חדשה מהאתר: ${name}`, text, html }),
      signal: AbortSignal.timeout(15000),
    })
  } catch {
    console.error('contact: Resend did not respond')
    return NextResponse.json({ message: 'השליחה נכשלה' }, { status: 502 })
  }

  if (!res.ok) {
    // Resend's error body has no visitor data, only the reason (e.g. unverified domain)
    console.error(`contact: Resend ${res.status}`, await res.text().catch(() => ''))
    return NextResponse.json({ message: 'השליחה נכשלה' }, { status: 502 })
  }
  console.info(`contact: sent, resend ${res.status}`)
  return NextResponse.json({ ok: true })
}

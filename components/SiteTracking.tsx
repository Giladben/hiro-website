'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { CONSENT_EVENT, type Consent, attribution, flushPending, readConsent, setConsent } from '@/lib/tracking'

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID

/** Meta's standard loader: defines window.fbq and loads fbevents.js. Runs only after consent. */
function loadPixel(id: string) {
  if (window.fbq) return
  const queue: unknown[][] = []
  const fbq = Object.assign((...args: unknown[]) => { if (fbq.callMethod) fbq.callMethod(...args); else queue.push(args) }, {
    callMethod: undefined as ((...a: unknown[]) => void) | undefined,
    queue, push: undefined as unknown, loaded: true, version: '2.0',
  })
  fbq.push = fbq
  window.fbq = fbq
  ;(window as unknown as { _fbq?: unknown })._fbq = fbq
  const s = document.createElement('script')
  s.async = true
  s.src = 'https://connect.facebook.net/en_US/fbevents.js'
  document.head.appendChild(s)
  // No automatic button/form scraping (it could pick up the apply form's name, phone and email)
  fbq('set', 'autoConfig', false, id)
  fbq('init', id)
}

/**
 * Keeps the visit's campaign source (utm_*, fbclid) for the application form, and runs the
 * Meta Pixel when NEXT_PUBLIC_META_PIXEL_ID is set: nothing loads until the visitor accepts.
 */
export function SiteTracking() {
  const pathname = usePathname()
  const [consent, setState] = useState<Consent | 'unknown'>('unknown')
  const lastPath = useRef<string | null>(null)

  useEffect(() => {
    const sync = () => setState(readConsent())
    sync()
    window.addEventListener(CONSENT_EVENT, sync)
    return () => window.removeEventListener(CONSENT_EVENT, sync)
  }, [])

  // Remember the source on every page, so landing on the home page or /jobs from an ad still counts
  useEffect(() => { attribution() }, [pathname])

  useEffect(() => {
    if (!PIXEL_ID || consent !== 'granted' || lastPath.current === pathname) return
    loadPixel(PIXEL_ID)
    lastPath.current = pathname
    window.fbq?.('track', 'PageView')
    flushPending()
  }, [consent, pathname])

  if (!PIXEL_ID || consent !== null) return null

  return (
    <div className="consent" role="region" aria-label="הסכמה לעוגיות">
      <p>
        נשמח להשתמש בעוגיות של Meta (פייסבוק ואינסטגרם) כדי למדוד אילו מודעות הביאו אותך לכאן. האתר עובד גם בלעדיהן.{' '}
        <a href="/privacy#legal-6" className="link-u">מדיניות הפרטיות</a>
      </p>
      <div className="consent-btns">
        <button type="button" className="btn btn-primary" onClick={() => setConsent('granted')}>מאשר/ת</button>
        <button type="button" className="btn btn-ghost" onClick={() => setConsent('denied')}>לא, תודה</button>
      </div>
      <style>{`
        .consent { position: fixed; z-index: 1000; bottom: 1.25rem; right: 1.25rem; max-width: 26rem;
          background: var(--card); color: var(--text); border: 1px solid var(--cb); border-radius: 18px;
          padding: 1.1rem 1.25rem; box-shadow: var(--hero-shadow); font-size: .92rem; line-height: 1.6; }
        .consent p { margin: 0 0 .9rem; color: var(--text2); }
        .consent-btns { display: flex; gap: .6rem; flex-wrap: wrap; }
        .consent .btn { padding: .6rem 1.2rem; font-size: .92rem; }
        @media (max-width: 640px) { .consent { left: 1rem; right: 1rem; bottom: 5rem; max-width: none; } }
      `}</style>
    </div>
  )
}

/** Footer link that lets a visitor change their answer: clears it and reloads, so the question shows again. */
export function ConsentSettingsLink() {
  if (!PIXEL_ID) return null
  return (
    <button type="button" className="ft-linkbtn" onClick={() => { setConsent(null); location.reload() }}>
      הגדרות עוגיות
    </button>
  )
}

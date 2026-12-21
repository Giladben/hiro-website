/* Campaign attribution and the Meta Pixel. Client-only helpers. */

const ATTR_KEY = 'hiro-attribution'
export const CONSENT_KEY = 'hiro-consent'
export const CONSENT_EVENT = 'hiro-consent-change'

const isAttrKey = (k: string) => k.startsWith('utm_') || k === 'fbclid'

/**
 * utm_* and fbclid for this visit: from the current URL, else from the first page of the visit.
 * A candidate who lands on /jobs from an ad and then opens a job keeps the ad's source.
 * Kept in sessionStorage (this tab only), never in a cookie.
 */
export function attribution(): Record<string, string> {
  const fromUrl = Object.fromEntries([...new URLSearchParams(location.search)].filter(([k]) => isAttrKey(k)))
  try {
    if (Object.keys(fromUrl).length) {
      sessionStorage.setItem(ATTR_KEY, JSON.stringify(fromUrl))
      return fromUrl
    }
    const saved = JSON.parse(sessionStorage.getItem(ATTR_KEY) ?? '{}')
    return saved && typeof saved === 'object' ? saved : {}
  } catch {
    return fromUrl
  }
}

/** The visit's utm_* only: the HirO API defines utm as utm_source, utm_medium and utm_campaign. */
export function utmForHiro(): Record<string, string> {
  return Object.fromEntries(Object.entries(attribution()).filter(([k]) => k.startsWith('utm_')))
}

export type Consent = 'granted' | 'denied' | null

export function readConsent(): Consent {
  try {
    const v = localStorage.getItem(CONSENT_KEY)
    return v === 'granted' || v === 'denied' ? v : null
  } catch { return null }
}

export function setConsent(v: Consent) {
  try { if (v) localStorage.setItem(CONSENT_KEY, v); else localStorage.removeItem(CONSENT_KEY) } catch { /* private mode */ }
  window.dispatchEvent(new Event(CONSENT_EVENT))
}

type Fbq = (...args: unknown[]) => void
declare global { interface Window { fbq?: Fbq } }

const pending: unknown[][] = []

/**
 * Sends a Pixel event, only if the visitor accepted. An event fired before the Pixel is set up
 * (a job page's ViewContent on the first page of a visit) waits until SiteTracking loads it.
 */
export function track(event: 'ViewContent' | 'Lead', params?: Record<string, unknown>) {
  if (readConsent() !== 'granted') return
  if (window.fbq) window.fbq('track', event, params)
  else pending.push(['track', event, params])
}

/** Sends events that waited for the Pixel. Called by SiteTracking right after the first PageView. */
export function flushPending() {
  while (pending.length) window.fbq?.(...pending.shift()!)
}

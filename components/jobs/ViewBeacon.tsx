'use client'

import { useEffect } from 'react'
import { attribution, track } from '@/lib/tracking'

/** Records one view per page load (POST /jobs/{id}/view) for reports and channel measurement. */
export function ViewBeacon({ jobId }: { jobId: string }) {
  useEffect(() => {
    const utm = attribution()
    track('ViewContent', { content_ids: [jobId], content_type: 'job' })
    const body = JSON.stringify({ referrer: document.referrer || undefined, utm: Object.keys(utm).length ? utm : undefined })
    const url = `/api/jobs/${encodeURIComponent(jobId)}/view`
    if (!navigator.sendBeacon?.(url, new Blob([body], { type: 'application/json' }))) {
      fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {})
    }
  }, [jobId])
  return null
}

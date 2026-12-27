import type { JobDetail } from './types'

/**
 * Google's job listings need a place for the job (jobLocation) unless it is
 * fully remote. A job saved in HirO with no city has neither, so its JobPosting
 * markup would only be reported as invalid: leave the markup out until the job
 * gets a city in HirO. The page itself stays as it is.
 */
export function canMarkUpJobPosting(job: Pick<JobDetail, 'locations' | 'workModel'>): boolean {
  return job.locations.length > 0 || job.workModel === 'remote'
}

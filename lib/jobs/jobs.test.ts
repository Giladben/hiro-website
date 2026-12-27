// Run with: node --test lib/jobs/jobs.test.ts
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { withRetry } from './retry.ts'
import { canMarkUpJobPosting } from './posting.ts'

const res = (status: number) => new Response('{}', { status })
const fast = { delayMs: 0 }

test('a 5xx is tried once more and the second answer wins', async () => {
  const answers = [res(502), res(200)]
  let calls = 0
  const r = await withRetry(async () => answers[calls++], fast)
  assert.equal(r.status, 200)
  assert.equal(calls, 2)
})

test('a network error is tried once more', async () => {
  let calls = 0
  const r = await withRetry(async () => { if (calls++ === 0) throw new TypeError('fetch failed'); return res(200) }, fast)
  assert.equal(r.status, 200)
  assert.equal(calls, 2)
})

test('two network errors in a row still throw, so the page shows a temporary error', async () => {
  let calls = 0
  await assert.rejects(withRetry(async () => { calls++; throw new TypeError('fetch failed') }, fast), /fetch failed/)
  assert.equal(calls, 2)
})

test('two 5xx in a row return the second 5xx (the caller throws on it)', async () => {
  let calls = 0
  const r = await withRetry(async () => { calls++; return res(503) }, fast)
  assert.equal(r.status, 503)
  assert.equal(calls, 2)
})

test('404, 410 and other 4xx are not retried: a removed job stays removed', async () => {
  for (const status of [400, 401, 404, 410]) {
    let calls = 0
    const r = await withRetry(async () => { calls++; return res(status) }, fast)
    assert.equal(r.status, status)
    assert.equal(calls, 1)
  }
})

test('the retry is told it is a retry, so it can differ from the first request', async () => {
  const seen: number[] = []
  await withRetry(async n => { seen.push(n); return res(seen.length === 1 ? 500 : 200) }, fast)
  assert.deepEqual(seen, [0, 1])
})

test('429 is retried', async () => {
  const answers = [res(429), res(200)]
  let calls = 0
  const r = await withRetry(async () => answers[calls++], fast)
  assert.equal(r.status, 200)
})

const place = { citySlug: 'ashklvn', cityName: 'אשקלון', regionSlug: 'south', regionName: 'דרום' }

test('a job with a city gets JobPosting markup', () => {
  assert.equal(canMarkUpJobPosting({ locations: [place], workModel: 'onsite' }), true)
})

test('a fully remote job with no city gets markup (TELECOMMUTE)', () => {
  assert.equal(canMarkUpJobPosting({ locations: [], workModel: 'remote' }), true)
})

test('a job with no city that is not remote gets no markup', () => {
  assert.equal(canMarkUpJobPosting({ locations: [], workModel: 'onsite' }), false)
  assert.equal(canMarkUpJobPosting({ locations: [], workModel: 'hybrid' }), false)
  assert.equal(canMarkUpJobPosting({ locations: [], workModel: '' }), false)
})

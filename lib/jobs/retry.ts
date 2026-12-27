const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

/**
 * Runs `attempt` again after a short pause when it fails with a network error,
 * a 5xx or a 429, so a brief hiccup in the HirO jobs API doesn't become a
 * server-error page that Google records. Any other answer is returned as is.
 *
 * `attempt` gets the try number (0, 1, ...). Inside a Next render a second
 * identical GET is answered from Next's per-render memo with the first, failed
 * answer, so a retry must differ from the first request (e.g. by a header).
 */
export async function withRetry(
  attempt: (tryNumber: number) => Promise<Response>,
  { retries = 1, delayMs = 400 }: { retries?: number; delayMs?: number } = {},
): Promise<Response> {
  for (let i = 0; ; i++) {
    try {
      const res = await attempt(i)
      if ((res.status >= 500 || res.status === 429) && i < retries) {
        // Don't cancel the unread body: inside a Next render the memo holds a clone of it, and the cancel never settles
        await sleep(delayMs)
        continue
      }
      return res
    } catch (err) {
      if (i >= retries) throw err
      await sleep(delayMs)
    }
  }
}

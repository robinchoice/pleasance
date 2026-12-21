import * as Sentry from '@sentry/bun'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || 'development',
  release: process.env.SENTRY_RELEASE,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    stackFrameVariables: false,
    frameContextLines: 0,
  },
  maxBreadcrumbs: 0,
  tracesSampleRate: 0,
  defaultIntegrations: false,
  integrations: [Sentry.onUncaughtExceptionIntegration(), Sentry.onUnhandledRejectionIntegration({ mode: 'strict' })],
  beforeSend(event) {
    delete event.request
    delete event.user
    return event
  },
})

export const app = new Hono()
app.onError((error, c) => {
  Sentry.captureException(error)
  console.error(error)
  return c.json({ error: 'Internal server error' }, 500)
})

// Traefik appends the address it saw to X-Forwarded-For, earlier entries come from the client.
const clientIp = (header: string | undefined) => header?.split(',').at(-1)?.trim() || 'unknown'

app.get('/', (c) => c.json({ ok: true }))

const FEEDBACK_REPO = 'robinchoice/savor-feedback'
const GITHUB_API_URL = process.env.GITHUB_API_URL || 'https://api.github.com'
const SCREENSHOT = /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/

const MAX_FEEDBACK_PER_IP = 5
const MAX_FEEDBACK_PER_HOUR = 30
const feedbackPerIp = new Map<string, number>()
let feedbackThisHour = 0
let feedbackWindow = 0
setInterval(() => {
  feedbackPerIp.clear()
  feedbackThisHour = 0
  feedbackWindow++
}, 60 * 60 * 1000)

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
const tableCell = (value: string) => value.replace(/\|/g, '\\|').replace(/\r\n?|\n/g, ' ')

const isContext = (value: unknown): value is [string, string][] =>
  Array.isArray(value) && value.length <= 12 && value.every((row) =>
    Array.isArray(row) && row.length === 2 &&
    typeof row[0] === 'string' && row[0].length <= 40 &&
    typeof row[1] === 'string' && row[1].length <= 500)

async function github(path: string, method: string, token: string, body: unknown) {
  const response = await fetch(`${GITHUB_API_URL}/repos/${FEEDBACK_REPO}${path}`, {
    method,
    headers: {
      Authorization:          `Bearer ${token}`,
      Accept:                 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type':         'application/json',
      'User-Agent':           'pleasance-api',
    },
    body: JSON.stringify(body),
    // Two calls stay within the Savor daemon's 60 s timeout.
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) {
    throw new Error(`GitHub ${method} ${path}: ${response.status} ${await response.text().catch(() => '')}`)
  }
}

app.post('/savor/feedback', bodyLimit({ maxSize: 5 * 1024 * 1024 }), async (c) => {
  // The Savor daemon sends JSON. Requiring it keeps browsers out: a cross-origin
  // JSON request needs a CORS preflight, which this route never answers.
  if (!c.req.header('content-type')?.toLowerCase().startsWith('application/json')) {
    return c.json({ error: 'Unsupported content type' }, 415)
  }

  const ip = clientIp(c.req.header('x-forwarded-for'))
  const count = (feedbackPerIp.get(ip) ?? 0) + 1
  feedbackPerIp.set(ip, count)
  if (count > MAX_FEEDBACK_PER_IP) {
    return c.json({ error: 'Too many requests' }, 429)
  }

  let body: Record<string, unknown>

  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Invalid JSON' }, 400)
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return c.json({ error: 'Invalid body' }, 400)
  }

  const { text, context, screenshot } = body

  const message = typeof text === 'string' ? text.trim() : ''
  if (!message || message.length > 4000) {
    return c.json({ error: 'Invalid text' }, 400)
  }

  if (!isContext(context)) {
    return c.json({ error: 'Invalid context' }, 400)
  }

  let image: { extension: string, content: string } | null = null
  if (screenshot != null) {
    const match = typeof screenshot === 'string' ? SCREENSHOT.exec(screenshot) : null
    if (!match || match[2].length % 4 !== 0 || Buffer.byteLength(match[2], 'base64') > 3 * 1024 * 1024) {
      return c.json({ error: 'Invalid screenshot' }, 400)
    }
    image = { extension: match[1] === 'jpeg' ? 'jpg' : 'png', content: match[2] }
  }

  const token = process.env.GITHUB_SAVOR_FEEDBACK_TOKEN
  if (!token) {
    return c.json({ error: 'Feedback not configured' }, 503)
  }

  if (feedbackThisHour >= MAX_FEEDBACK_PER_HOUR) {
    return c.json({ error: 'Too many requests' }, 429)
  }
  feedbackThisHour++
  const countedIn = feedbackWindow

  const firstLine = message.split('\n')[0].trim()
  // GitHub rejects titles over 256 characters, so cut by length as well as by grapheme.
  const titleChars = Array.from(graphemes.segment(firstLine), ({ segment }) => segment)
  let title = firstLine
  if (titleChars.length > 70 || firstLine.length > 250) {
    title = ''
    for (const char of titleChars.slice(0, 69)) {
      if (title.length + char.length > 250) break
      title += char
    }
    title += '…'
  }
  const sections = [message]
  let committed = false

  try {
    if (image) {
      const path = `screenshots/${crypto.randomUUID()}.${image.extension}`
      await github(`/contents/${path}`, 'PUT', token, {
        message: `Add ${path}`,
        content: image.content,
        branch:  'main',
      })
      committed = true
      sections.push(`![Screenshot](https://github.com/${FEEDBACK_REPO}/blob/main/${path}?raw=true)`)
    }

    if (context.length) {
      sections.push([
        '| Context | Value |',
        '| --- | --- |',
        ...context.map(([label, value]) => `| ${tableCell(label)} | ${tableCell(value)} |`),
      ].join('\n'))
    }

    await github('/issues', 'POST', token, {
      title,
      body:   sections.join('\n\n'),
      labels: ['bug', 'feedback'],
    })
  } catch (error) {
    // Failed sends must not use up the hourly cap during a GitHub outage,
    // unless a screenshot already landed in the repo, a timed-out call may still have
    // gone through on GitHub's side, or the hourly reset ran meanwhile.
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError'
    if (!committed && !timedOut && countedIn === feedbackWindow) feedbackThisHour--
    console.error('GitHub error:', error)
    Sentry.captureException(error)
    return c.json({ error: 'Send failed' }, 502)
  }

  return c.json({ ok: true })
})

export default {
  port: Number(process.env.PORT) || 3000,
  fetch: app.fetch,
}

// Tests the API through its interface: app.request() with the same headers the
// Savor daemon sends. /savor/feedback talks to a fake GitHub.
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'

const githubRequests: { method: string, path: string, body: any }[] = []
async function fakeGithub(request: Request) {
  githubRequests.push({ method: request.method, path: new URL(request.url).pathname, body: await request.json() })
  return Response.json({ ok: true }, { status: 201 })
}
const github = Bun.serve({ port: 0, fetch: fakeGithub })
process.env.GITHUB_API_URL = `http://localhost:${github.port}`
delete process.env.GITHUB_SAVOR_FEEDBACK_TOKEN
const { app } = await import('./index.ts')
afterAll(() => github.stop(true))

let ipCounter = 0
const feedback = (body: unknown, headers: Record<string, string> = {}) =>
  app.request('/savor/feedback', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `10.0.0.${++ipCounter}`, ...headers },
    body:    typeof body === 'string' ? body : JSON.stringify(body),
  })

test('GET / answers ok', async () => {
  expect(await (await app.request('/')).json()).toEqual({ ok: true })
})

describe('/savor/feedback', () => {
  const valid = { text: 'Button does nothing\n\nSteps: click it', context: [['Agents', 'claude 2.1']] }

  test('accepts JSON content types case-insensitively and rejects others', async () => {
    const response = await feedback(valid, { 'Content-Type': 'text/plain' })
    expect(response.status).toBe(415)
    expect((await feedback(valid, { 'Content-Type': 'Application/JSON; charset=utf-8' })).status).toBe(503)
  })

  test('validates text, context and screenshot', async () => {
    expect((await feedback('[]')).status).toBe(400)
    expect((await feedback({ ...valid, text: '   ' })).status).toBe(400)
    expect((await feedback({ ...valid, text: 'x'.repeat(4001) })).status).toBe(400)
    expect((await feedback({ ...valid, context: [['too', 'few', 'cols']] })).status).toBe(400)
    expect((await feedback({ ...valid, context: { Agents: 'claude' } })).status).toBe(400)
    expect((await feedback({ ...valid, screenshot: 'data:image/gif;base64,R0lGODlh' })).status).toBe(400)
    expect((await feedback({ ...valid, screenshot: 'https://example.org/x.png' })).status).toBe(400)
  })

  test('keys the limit on the proxy-appended address, not client-supplied ones', async () => {
    const request = (i: number) => feedback({ ...valid, text: '' }, { 'X-Forwarded-For': `1.2.3.${i}, 10.1.0.2` })
    for (let i = 0; i < 5; i++) expect((await request(i)).status).toBe(400)
    expect((await request(5)).status).toBe(429)
  })

  test('answers 503 without a token', async () => {
    expect((await feedback(valid)).status).toBe(503)
    expect(githubRequests).toHaveLength(0)
  })

  describe('with a token', () => {
    beforeAll(() => { process.env.GITHUB_SAVOR_FEEDBACK_TOKEN = 'test-token' })
    afterAll(() => { delete process.env.GITHUB_SAVOR_FEEDBACK_TOKEN })
    beforeEach(() => {
      githubRequests.length = 0
      github.reload({ fetch: fakeGithub })
    })

    test('files an issue with the screenshot and a context table', async () => {
      const screenshot = `data:image/png;base64,${Buffer.from('png').toString('base64')}`
      const response = await feedback({ ...valid, screenshot, context: [['A | B', 'line\nbreak'], ['CR', 'a\r\nb\rc']] })
      expect(response.status).toBe(200)
      expect(githubRequests.map((r) => [r.method, r.path.replace(/[0-9a-f-]{36}/, 'UUID')])).toEqual([
        ['PUT', '/repos/robinchoice/savor-feedback/contents/screenshots/UUID.png'],
        ['POST', '/repos/robinchoice/savor-feedback/issues'],
      ])
      const issue = githubRequests[1].body
      expect(issue.title).toBe('Button does nothing')
      expect(issue.labels).toEqual(['bug', 'feedback'])
      expect(issue.body).toContain('![Screenshot](https://github.com/robinchoice/savor-feedback/blob/main/screenshots/')
      expect(issue.body).toContain('| A \\| B | line break |')
      expect(issue.body).toContain('| CR | a b c |')
    })

    test('truncates long titles by grapheme', async () => {
      const text = '👍'.repeat(80)
      expect((await feedback({ ...valid, text })).status).toBe(200)
      expect(githubRequests[0].body.title).toBe(`${'👍'.repeat(69)}…`)
    })

    test('keeps long emoji titles under the GitHub length limit', async () => {
      const text = '👩‍💻'.repeat(80)
      expect((await feedback({ ...valid, text })).status).toBe(200)
      expect(githubRequests[0].body.title).toBe(`${'👩‍💻'.repeat(50)}…`)
    })

    test('reports GitHub failures as 502 without using up the hourly cap', async () => {
      github.reload({ fetch: () => new Response('nope', { status: 500 }) })
      for (let i = 0; i < 30; i++) expect((await feedback(valid)).status).toBe(502)
      github.reload({ fetch: fakeGithub })
      expect((await feedback(valid)).status).toBe(200)
    })
  })
})

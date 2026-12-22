import { expect, test } from 'bun:test'

import app from '../src/worker/index'

test('health and unknown API routes always answer with JSON', async () => {
  const health = await app.request('https://example.test/api/health')
  expect(health.status).toBe(200)
  expect(((await health.json()) as { ok: boolean }).ok).toBe(true)

  for (const [method, path] of [
    ['GET', '/api/missing'],
    ['POST', '/api/missing'],
    ['GET', '/api/classify'],
  ] as const) {
    const response = await app.request(`https://example.test${path}`, { method })
    expect(response.status).toBe(404)
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(((await response.json()) as { error: string }).error).toBeString()
  }
})

test('malformed JSON and oversized bodies get JSON errors, not server errors', async () => {
  const malformed = await app.request('https://example.test/api/classify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{',
  })
  expect(malformed.status).toBe(400)
  expect(((await malformed.json()) as { error: string }).error).toBeString()

  const oversized = await app.request('https://example.test/api/classify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'x'.repeat(70_000) }),
  })
  expect(oversized.status).toBe(413)
  expect(((await oversized.json()) as { error: string }).error).toBeString()
})

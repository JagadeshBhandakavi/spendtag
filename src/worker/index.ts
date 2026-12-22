import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'

import { classify, DEFAULT_MODEL, modelSummary } from '../nlp/classifier'
import { MODEL_NAMES, type ModelName } from '../nlp/types'

type Env = { ASSETS: Fetcher }

const app = new Hono<{ Bindings: Env }>()

const MISSING_INPUT = 'Send a JSON object with "text" or "messages".'
const isModelName = (value: unknown): value is ModelName => typeof value === 'string' && (MODEL_NAMES as readonly string[]).includes(value)

app.use('/api/classify', bodyLimit({ maxSize: 64 * 1024, onError: (c) => c.json({ error: 'Request is too large.' }, 413) }))

app.get('/api/health', (c) => c.json({ ok: true }))

// Summary of the shipped model: metrics, categories and training metadata.
app.get('/api/model', (c) => c.json(modelSummary()))

// Tag one description (`text`) or a block of them (`messages`).
app.post('/api/classify', async (c) => {
  const body = await c.req.json<Record<string, unknown>>().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) return c.json({ error: MISSING_INPUT }, 400)

  const { text, messages, model } = body
  if (model !== undefined && !isModelName(model)) {
    return c.json({ error: `Unknown model. Use one of: ${MODEL_NAMES.join(', ')}.` }, 400)
  }
  const chosen: ModelName = model ?? DEFAULT_MODEL

  let inputs: string[]
  if (typeof text === 'string') {
    const trimmed = text.trim()
    if (!trimmed || trimmed.length > 500) return c.json({ error: 'Enter a description with 1 to 500 characters.' }, 400)
    inputs = [trimmed]
  } else if (Array.isArray(messages)) {
    if (messages.length === 0 || messages.length > 50) return c.json({ error: 'Send between 1 and 50 messages.' }, 400)
    if (!messages.every((item): item is string => typeof item === 'string' && item.trim().length > 0 && item.length <= 500)) {
      return c.json({ error: 'Each message must be text with 1 to 500 characters.' }, 400)
    }
    if (messages.reduce((sum, item) => sum + item.length, 0) > 12_000) {
      return c.json({ error: 'The messages are too long in total. Send at most 12,000 characters.' }, 400)
    }
    inputs = messages.map((item) => item.trim())
  } else {
    return c.json({ error: MISSING_INPUT }, 400)
  }

  const predictions = inputs.map((input) => {
    const prediction = classify(input, chosen)!
    return {
      text: prediction.text,
      category: prediction.category,
      confidence: Number(prediction.confidence.toFixed(4)),
      probabilities: Object.fromEntries(prediction.ranked.map((item) => [item.category, Number(item.probability.toFixed(4))])),
      signals: prediction.signals.map((signal) => ({ term: signal.term, weight: Number(signal.weight.toFixed(3)) })),
      tokens: prediction.tokens,
    }
  })

  return c.json({ model: chosen, predictions })
})

app.all('/api/*', (c) => c.json({ error: 'Not found.' }, 404))

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default app

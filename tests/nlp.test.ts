import { expect, test } from 'bun:test'

import { CATEGORIES } from '../src/nlp/categories'
import { analyze, artifact, classify, DEFAULT_MODEL } from '../src/nlp/classifier'
import { flattenData, testData, trainingData } from '../src/nlp/dataset'
import { tokenize } from '../src/nlp/preprocess'
import { fitTfidf, vectorize } from '../src/nlp/tfidf'
import { MODEL_NAMES } from '../src/nlp/types'
import app from '../src/worker/index'

test('preprocessing strips amounts, dates, card numbers and filler but keeps the merchant', () => {
  const tokens = tokenize('Rs.450.00 debited from A/c XX4412 on 12-06-26 to SWIGGY*ORDER. UPI Ref 614233. Avl Bal Rs 12,480.50')
  expect(tokens).toContain('swiggy')
  expect(tokens.join(' ')).not.toMatch(/\d/)
  expect(tokens).not.toContain('614233')
  expect(tokens).not.toContain('rs')
  expect(tokens).not.toContain('balance')
  // Amounts must not change the result.
  expect(tokenize('Rs 2,000 transferred to RAHUL via NEFT')).toEqual(tokenize('Rs 2500 transferred to Rahul via NEFT'))
})

test('TF-IDF vectors are normalised and ignore unknown words', () => {
  const model = fitTfidf([tokenize('swiggy order coffee'), tokenize('uber cab ride'), tokenize('swiggy coffee')])
  const vector = vectorize(tokenize('swiggy coffee zzzunknown'), model)
  const norm = Math.sqrt(vector.values.reduce((sum, value) => sum + value * value, 0))
  expect(norm).toBeCloseTo(1, 6)
  expect(vector.indices.length).toBeGreaterThan(0)
  expect(model.terms).not.toContain('zzzunknown')
})

test('trained model tags held-out messages with high macro F1', () => {
  const samples = flattenData(testData)
  let correct = 0
  for (const sample of samples) {
    const prediction = classify(sample.text, DEFAULT_MODEL)
    expect(prediction?.category).toBeString()
    if (prediction?.category === sample.label) correct++
  }
  expect(correct / samples.length).toBeGreaterThanOrEqual(0.9)
  expect(artifact.evaluation[DEFAULT_MODEL].macroF1).toBeGreaterThanOrEqual(0.9)
  expect(artifact.meta.testDocs).toBe(samples.length)
  expect(artifact.meta.trainDocs).toBe(flattenData(trainingData).length)
})

test('both models return ranked probabilities that sum to one and show signals', () => {
  for (const model of MODEL_NAMES) {
    const analysis = analyze('Rs 450 debited to SWIGGY via UPI', model)
    const prediction = analysis.prediction!
    expect(prediction.category).toBe('Food')
    expect(prediction.ranked.map((item) => item.category).sort()).toEqual([...CATEGORIES].sort())
    const total = prediction.ranked.reduce((sum, item) => sum + item.probability, 0)
    expect(total).toBeCloseTo(1, 6)
    // Short messages give flatter posteriors, so check a clear top-1 instead of a fixed floor.
    expect(prediction.confidence).toBeGreaterThan(0.4)
    expect(prediction.confidence).toBeGreaterThan(prediction.ranked[1].probability * 2)
    expect(prediction.signals.some((signal) => signal.term === 'swiggy')).toBe(true)
    expect(analysis.terms.length).toBeGreaterThan(0)
  }
})

test('blank input returns null instead of a guess', () => {
  expect(classify('   ')).toBeNull()
})

test('classify API tags single and batch messages and rejects bad input with JSON', async () => {
  const ok = await app.request('https://example.test/api/classify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Rs 1,870 paid to BESCOM electricity bill' }),
  })
  expect(ok.status).toBe(200)
  const body = (await ok.json()) as { model: string; predictions: Array<{ category: string; confidence: number; signals: unknown[] }> }
  expect(body.model).toBeString()
  expect(body.predictions[0].category).toBe('Bills')
  expect(body.predictions[0].confidence).toBeGreaterThan(0.5)
  expect(body.predictions[0].signals.length).toBeGreaterThan(0)

  const batch = await app.request('https://example.test/api/classify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: ['Uber ride Rs 240', 'Netflix subscription Rs 649'], model: 'naiveBayes' }),
  })
  expect(batch.status).toBe(200)
  const batchBody = (await batch.json()) as { model: string; predictions: Array<{ category: string }> }
  expect(batchBody.model).toBe('naiveBayes')
  expect(batchBody.predictions.map((item) => item.category)).toEqual(['Travel', 'Entertainment'])

  const invalidBodies = ['null', '[]', '{}', '{"text": 42}', '{"text": "   "}', '{"model": "tree", "text": "hi"}', '{"messages": []}', '{"messages": [""]}']
  for (const invalid of invalidBodies) {
    const response = await app.request('https://example.test/api/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: invalid,
    })
    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(response.status).toBeLessThan(500)
    expect(((await response.json()) as { error: string }).error).toBeString()
  }

  const model = await app.request('https://example.test/api/model')
  expect(model.status).toBe(200)
  const summary = (await model.json()) as { selected: string; categories: string[] }
  expect(summary.selected).toBe(DEFAULT_MODEL)
  expect(summary.categories.length).toBe(CATEGORIES.length)
})

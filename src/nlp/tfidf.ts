import { buildTerms } from './preprocess'

/** Fitted TF-IDF vectoriser: term list, IDF weights and n-gram setting. */
export interface TfidfModel {
  ngramMax: number
  minDf: number
  terms: string[]
  idf: number[]
}

/** A single document as (feature index, weight) pairs, sorted by index. */
export interface SparseVector {
  indices: number[]
  values: number[]
}

const indexes = new WeakMap<TfidfModel, Map<string, number>>()

function indexOf(model: TfidfModel): Map<string, number> {
  let index = indexes.get(model)
  if (!index) {
    index = new Map(model.terms.map((term, i) => [term, i]))
    indexes.set(model, index)
  }
  return index
}

/**
 * Fit IDF on tokenised training documents. Unigrams are kept from their first
 * appearance; bigrams need at least `minDf` documents. IDF uses the smoothed
 * formula ln((1 + N) / (1 + df)) + 1 so it is always positive.
 */
export function fitTfidf(docs: string[][], options: { ngramMax?: number; minDf?: number } = {}): TfidfModel {
  const ngramMax = options.ngramMax ?? 2
  const minDf = options.minDf ?? 2
  const documentCount = docs.length
  const frequency = new Map<string, number>()
  for (const tokens of docs) {
    for (const term of new Set(buildTerms(tokens, ngramMax))) {
      frequency.set(term, (frequency.get(term) ?? 0) + 1)
    }
  }
  const kept = [...frequency.entries()]
    .filter(([term, count]) => (term.includes(' ') ? count >= minDf : true))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return {
    ngramMax,
    minDf,
    terms: kept.map(([term]) => term),
    idf: kept.map(([, count]) => Math.log((1 + documentCount) / (1 + count)) + 1),
  }
}

/**
 * Turn tokens into an L2-normalised TF-IDF vector. Term frequency is
 * sublinear (1 + ln(count)); terms missing from the vocabulary are skipped.
 */
export function vectorize(tokens: string[], model: TfidfModel): SparseVector {
  const index = indexOf(model)
  const counts = new Map<number, number>()
  for (const term of buildTerms(tokens, model.ngramMax)) {
    const position = index.get(term)
    if (position === undefined) continue
    counts.set(position, (counts.get(position) ?? 0) + 1)
  }
  const indices = [...counts.keys()].sort((a, b) => a - b)
  const raw = indices.map((i) => 1 + Math.log(counts.get(i)!))
  const norm = Math.sqrt(raw.reduce((sum, value) => sum + value * value, 0)) || 1
  return { indices, values: raw.map((value) => value / norm) }
}

/** The heaviest TF-IDF terms in a vector, for inspection. */
export function weightedTerms(features: SparseVector, model: TfidfModel, limit = 8): { term: string; value: number }[] {
  return features.indices
    .map((featureIndex, k) => ({ term: model.terms[featureIndex], value: features.values[k] * model.idf[featureIndex] }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit)
}

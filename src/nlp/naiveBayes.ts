import type { SparseVector } from './tfidf'

/**
 * Multinomial Naive Bayes over TF-IDF features.
 * featureLogProb[class][feature] is log P(feature | class), smoothed with
 * additive (Laplace) smoothing so an unseen word never gets probability 0.
 */
export interface NaiveBayesModel {
  alpha: number
  logPriors: number[]
  featureLogProb: number[][]
}

export function trainNaiveBayes(
  docs: SparseVector[],
  labels: number[],
  classCount: number,
  featureCount: number,
  alpha = 0.5,
): NaiveBayesModel {
  const documentCounts = new Array<number>(classCount).fill(0)
  const sums = Array.from({ length: classCount }, () => new Float64Array(featureCount))
  const totals = new Float64Array(classCount)

  docs.forEach((doc, d) => {
    const label = labels[d]
    documentCounts[label]++
    doc.indices.forEach((featureIndex, k) => {
      const value = doc.values[k]
      sums[label][featureIndex] += value
      totals[label] += value
    })
  })

  const logPriors = documentCounts.map((count) => Math.log(Math.max(count, 1) / docs.length))
  const featureLogProb = sums.map((row, label) => {
    const logDenominator = Math.log(totals[label] + alpha * featureCount)
    return Array.from(row, (value) => Math.log(value + alpha) - logDenominator)
  })

  return { alpha, logPriors, featureLogProb }
}

/** Log joint scores, one per class. Softmax turns them into probabilities. */
export function scoreNaiveBayes(model: NaiveBayesModel, features: SparseVector): number[] {
  return model.logPriors.map((prior, label) => {
    let score = prior
    const logProb = model.featureLogProb[label]
    features.indices.forEach((featureIndex, k) => {
      score += features.values[k] * logProb[featureIndex]
    })
    return score
  })
}

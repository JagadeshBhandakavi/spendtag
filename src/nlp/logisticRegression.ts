import type { SparseVector } from './tfidf'

/**
 * Multinomial logistic regression (softmax classifier).
 * weights[class][feature] is the weight of one TF-IDF term for one class;
 * bias[class] is its intercept.
 */
export interface LogisticRegressionModel {
  lambda: number
  bias: number[]
  weights: number[][]
}

export interface LogisticRegressionOptions {
  epochs?: number
  learningRate?: number
  lambda?: number
}

/**
 * Full-batch gradient descent on cross-entropy loss with L2 regularisation.
 * Starts from zeros, so training is deterministic. Each epoch computes the
 * softmax probabilities for every document, accumulates the error gradient
 * and takes one step.
 */
export function trainLogisticRegression(
  docs: SparseVector[],
  labels: number[],
  classCount: number,
  featureCount: number,
  options: LogisticRegressionOptions = {},
): LogisticRegressionModel {
  const epochs = options.epochs ?? 400
  const learningRate = options.learningRate ?? 0.5
  const lambda = options.lambda ?? 0.001
  const exampleCount = docs.length

  const weights = Array.from({ length: classCount }, () => new Float64Array(featureCount))
  const bias = new Float64Array(classCount)
  const gradWeights = Array.from({ length: classCount }, () => new Float64Array(featureCount))
  const gradBias = new Float64Array(classCount)
  const probabilities = new Float64Array(classCount)

  for (let epoch = 0; epoch < epochs; epoch++) {
    for (let label = 0; label < classCount; label++) {
      gradWeights[label].fill(0)
      gradBias[label] = 0
    }

    for (let d = 0; d < exampleCount; d++) {
      const doc = docs[d]
      let maxLogit = -Infinity
      for (let label = 0; label < classCount; label++) {
        let logit = bias[label]
        const row = weights[label]
        for (let k = 0; k < doc.indices.length; k++) logit += row[doc.indices[k]] * doc.values[k]
        probabilities[label] = logit
        if (logit > maxLogit) maxLogit = logit
      }
      let sum = 0
      for (let label = 0; label < classCount; label++) {
        probabilities[label] = Math.exp(probabilities[label] - maxLogit)
        sum += probabilities[label]
      }
      for (let label = 0; label < classCount; label++) {
        const diff = probabilities[label] / sum - (label === labels[d] ? 1 : 0)
        gradBias[label] += diff
        const gradient = gradWeights[label]
        for (let k = 0; k < doc.indices.length; k++) {
          gradient[doc.indices[k]] += diff * doc.values[k]
        }
      }
    }

    for (let label = 0; label < classCount; label++) {
      bias[label] -= learningRate * (gradBias[label] / exampleCount)
      const row = weights[label]
      const gradient = gradWeights[label]
      for (let j = 0; j < featureCount; j++) {
        row[j] -= learningRate * (gradient[j] / exampleCount + lambda * row[j])
      }
    }
  }

  return { lambda, bias: [...bias], weights: weights.map((row) => [...row]) }
}

/** Raw class logits for one document. */
export function scoreLogisticRegression(model: LogisticRegressionModel, features: SparseVector): number[] {
  return model.weights.map((row, label) => {
    let logit = model.bias[label]
    features.indices.forEach((featureIndex, k) => {
      logit += row[featureIndex] * features.values[k]
    })
    return logit
  })
}

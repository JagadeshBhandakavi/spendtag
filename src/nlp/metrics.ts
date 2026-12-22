export interface ClassMetrics {
  category: string
  precision: number
  recall: number
  f1: number
  support: number
}

export interface Evaluation {
  accuracy: number
  macroF1: number
  perClass: ClassMetrics[]
  /** confusion[actual][predicted] = number of documents. */
  confusion: number[][]
}

const round = (value: number, digits = 4) => {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

/** Argmax of one score row; the first class wins ties. */
export function argmax(scores: number[]): number {
  let best = 0
  for (let i = 1; i < scores.length; i++) if (scores[i] > scores[best]) best = i
  return best
}

/** Accuracy, macro-averaged F1, per-class scores and a confusion matrix. */
export function evaluateLogits(scores: number[][], truth: number[], categories: readonly string[]): Evaluation {
  const classCount = categories.length
  const confusion = Array.from({ length: classCount }, () => new Array<number>(classCount).fill(0))
  let correct = 0
  scores.forEach((row, i) => {
    const predicted = argmax(row)
    confusion[truth[i]][predicted]++
    if (predicted === truth[i]) correct++
  })

  const perClass = categories.map((category, label) => {
    const support = confusion[label].reduce((sum, value) => sum + value, 0)
    const predictedCount = confusion.reduce((sum, row) => sum + row[label], 0)
    const truePositives = confusion[label][label]
    const precision = predictedCount ? truePositives / predictedCount : 0
    const recall = support ? truePositives / support : 0
    const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0
    return { category, precision: round(precision), recall: round(recall), f1: round(f1), support }
  })

  return {
    accuracy: round(scores.length ? correct / scores.length : 0),
    macroF1: round(perClass.reduce((sum, item) => sum + item.f1, 0) / classCount),
    perClass,
    confusion,
  }
}

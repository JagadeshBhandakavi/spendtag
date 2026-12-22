import type { ModelName } from '../../nlp/types'

export const MODEL_LABELS: Record<ModelName, { name: string; blurb: string }> = {
  logisticRegression: {
    name: 'Logistic Regression',
    blurb: 'Learns one weight per word per tag. Softmax turns the summed weights into probabilities.',
  },
  naiveBayes: {
    name: 'Naive Bayes',
    blurb: 'Adds how strongly each word favours each tag and picks the highest total.',
  },
}

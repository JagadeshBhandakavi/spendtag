import type { Category } from './categories'
import type { LogisticRegressionModel } from './logisticRegression'
import type { Evaluation } from './metrics'
import type { NaiveBayesModel } from './naiveBayes'
import type { TfidfModel } from './tfidf'

/** The two classifiers, in display order. */
export const MODEL_NAMES = ['logisticRegression', 'naiveBayes'] as const

export type ModelName = (typeof MODEL_NAMES)[number]

export interface CrossValidationSummary {
  accuracy: number
  macroF1: number
  folds: number
}

/** The trained, ready-to-ship model. `scripts/train.ts` writes this as JSON. */
export interface ModelArtifact {
  version: 1
  categories: Category[]
  selected: ModelName
  tfidf: TfidfModel
  naiveBayes: NaiveBayesModel
  logisticRegression: LogisticRegressionModel
  evaluation: Record<ModelName, Evaluation>
  crossValidation: Record<ModelName, CrossValidationSummary>
  meta: {
    trainDocs: number
    testDocs: number
    features: number
    vocabulary: number
    categoryCounts: Record<Category, number>
    selectionNote: string
  }
}

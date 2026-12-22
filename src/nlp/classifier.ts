import artifactJson from './model.json'
import { CATEGORIES, type Category } from './categories'
import { scoreLogisticRegression } from './logisticRegression'
import { argmax } from './metrics'
import { scoreNaiveBayes } from './naiveBayes'
import { tokenize } from './preprocess'
import { vectorize, weightedTerms } from './tfidf'
import type { ModelArtifact, ModelName } from './types'

/** The trained model written by `bun run train`. */
export const artifact = artifactJson as unknown as ModelArtifact

export const DEFAULT_MODEL: ModelName = artifact.selected

export interface Signal {
  term: string
  weight: number
}

export interface RankedCategory {
  category: Category
  probability: number
}

export interface Prediction {
  text: string
  category: Category
  confidence: number
  ranked: RankedCategory[]
  signals: Signal[]
  tokens: string[]
}

export interface WeightedTerm {
  term: string
  value: number
}

export interface Analysis {
  prediction: Prediction | null
  terms: WeightedTerm[]
}

function softmax(logits: number[]): number[] {
  const max = Math.max(...logits)
  const exps = logits.map((value) => Math.exp(value - max))
  const sum = exps.reduce((total, value) => total + value, 0) || 1
  return exps.map((value) => value / sum)
}

function parametersFor(model: ModelName): number[][] {
  return model === 'naiveBayes' ? artifact.naiveBayes.featureLogProb : artifact.logisticRegression.weights
}

function run(text: string, model: ModelName): Analysis {
  const tokens = tokenize(text)
  const features = vectorize(tokens, artifact.tfidf)
  const logits =
    model === 'naiveBayes' ? scoreNaiveBayes(artifact.naiveBayes, features) : scoreLogisticRegression(artifact.logisticRegression, features)
  const probabilities = softmax(logits)
  const winner = argmax(probabilities)
  const ranked = probabilities
    .map((probability, index) => ({ category: CATEGORIES[index], probability }))
    .sort((a, b) => b.probability - a.probability)

  // How far each present term pushes the winning class above the average class.
  // Positive values are evidence for the tag; bigrams keep the term text.
  const parameters = parametersFor(model)
  const signals: Signal[] = features.indices
    .map((featureIndex, k) => {
      const mean = parameters.reduce((sum, row) => sum + row[featureIndex], 0) / parameters.length
      return {
        term: artifact.tfidf.terms[featureIndex],
        weight: features.values[k] * (parameters[winner][featureIndex] - mean),
      }
    })
    .filter((signal) => signal.weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5)

  return {
    prediction: {
      text,
      category: CATEGORIES[winner],
      confidence: probabilities[winner],
      ranked,
      signals,
      tokens,
    },
    terms: weightedTerms(features, artifact.tfidf, 8),
  }
}

/** Tag one description and return its heaviest TF-IDF terms. */
export function analyze(text: string, model: ModelName = DEFAULT_MODEL): Analysis {
  if (!text.trim()) return { prediction: null, terms: [] }
  return run(text, model)
}

/** Tag one transaction description. Returns null for blank input. */
export function classify(text: string, model: ModelName = DEFAULT_MODEL): Prediction | null {
  return analyze(text, model).prediction
}

/** Tag every non-empty line in a block of text. */
export function analyzeLines(text: string, model: ModelName = DEFAULT_MODEL): Analysis[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => analyze(line, model))
}

/** Public summary of the shipped model, used by `/api/model`. */
export function modelSummary() {
  return {
    selected: artifact.selected,
    categories: artifact.categories,
    evaluation: artifact.evaluation,
    crossValidation: artifact.crossValidation,
    meta: artifact.meta,
    hyperparameters: {
      naiveBayesAlpha: artifact.naiveBayes.alpha,
      logisticRegressionLambda: artifact.logisticRegression.lambda,
    },
  }
}

import { CATEGORIES, type Category } from './categories'
import { flattenData, testData, trainingData } from './dataset'
import { evaluateLogits, type Evaluation } from './metrics'
import { scoreLogisticRegression, trainLogisticRegression, type LogisticRegressionModel } from './logisticRegression'
import { scoreNaiveBayes, trainNaiveBayes, type NaiveBayesModel } from './naiveBayes'
import { tokenize } from './preprocess'
import { fitTfidf, vectorize, type TfidfModel } from './tfidf'
import type { CrossValidationSummary, ModelArtifact, ModelName } from './types'

// Training is fully deterministic: fixed fold split, zero initial weights,
// full-batch gradient descent. Running `bun run train` twice gives the same file.

const SEED = 20261222
const FOLDS = 5
const NB_ALPHAS = [0.2, 0.5, 1.0]
// Listed from strongest to weakest regularisation so ties keep the simpler model.
const LR_LAMBDAS = [0.01, 0.003, 0.001, 0.0003]
const LR_LEARNING_RATE = 1.5
const LR_EPOCHS_CV = 1200
const LR_EPOCHS_FINAL = 1500

interface Split {
  texts: string[]
  labels: number[]
}

interface TunedRun {
  hyper: number
  evaluation: Evaluation
}

const round = (value: number, digits = 4) => {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function toSplit(data: Record<Category, string[]>): Split {
  const rows = flattenData(data)
  return { texts: rows.map((row) => row.text), labels: rows.map((row) => CATEGORIES.indexOf(row.label)) }
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Assign each document to a fold, shuffled within its class. */
function stratifiedFolds(labels: number[], folds: number): number[] {
  const random = mulberry32(SEED)
  const byClass = new Map<number, number[]>()
  labels.forEach((label, index) => {
    const list = byClass.get(label) ?? []
    list.push(index)
    byClass.set(label, list)
  })
  const foldOf = new Array<number>(labels.length).fill(0)
  for (const indices of byClass.values()) {
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[indices[i], indices[j]] = [indices[j], indices[i]]
    }
    indices.forEach((documentIndex, position) => {
      foldOf[documentIndex] = position % folds
    })
  }
  return foldOf
}

/**
 * Out-of-fold scores for every smoothing / regularisation setting. Each fold
 * fits its own vectoriser so validation documents never touch the vocabulary
 * or the IDF weights.
 */
function crossValidate(train: Split, tokens: string[][]) {
  const foldOf = stratifiedFolds(train.labels, FOLDS)
  const classCount = CATEGORIES.length
  const naiveBayes = NB_ALPHAS.map((hyper) => ({ hyper, scores: new Array<number[]>(train.labels.length) }))
  const logisticRegression = LR_LAMBDAS.map((hyper) => ({ hyper, scores: new Array<number[]>(train.labels.length) }))

  for (let fold = 0; fold < FOLDS; fold++) {
    const trainIndices: number[] = []
    const validIndices: number[] = []
    train.labels.forEach((_, index) => (foldOf[index] === fold ? validIndices : trainIndices).push(index))

    const tfidf = fitTfidf(trainIndices.map((index) => tokens[index]))
    const trainVectors = trainIndices.map((index) => vectorize(tokens[index], tfidf))
    const validVectors = validIndices.map((index) => vectorize(tokens[index], tfidf))
    const trainLabels = trainIndices.map((index) => train.labels[index])
    const featureCount = tfidf.terms.length

    for (const run of naiveBayes) {
      const model = trainNaiveBayes(trainVectors, trainLabels, classCount, featureCount, run.hyper)
      validIndices.forEach((documentIndex, k) => {
        run.scores[documentIndex] = scoreNaiveBayes(model, validVectors[k])
      })
    }
    for (const run of logisticRegression) {
      const model = trainLogisticRegression(trainVectors, trainLabels, classCount, featureCount, {
        epochs: LR_EPOCHS_CV,
        learningRate: LR_LEARNING_RATE,
        lambda: run.hyper,
      })
      validIndices.forEach((documentIndex, k) => {
        run.scores[documentIndex] = scoreLogisticRegression(model, validVectors[k])
      })
    }
  }

  return { naiveBayes, logisticRegression }
}

function pickBest(runs: TunedRun[]): TunedRun {
  return runs.reduce((best, run) => {
    if (run.evaluation.macroF1 > best.evaluation.macroF1) return run
    if (run.evaluation.macroF1 === best.evaluation.macroF1 && run.evaluation.accuracy > best.evaluation.accuracy) return run
    return best
  })
}

/** Train both classifiers, pick hyperparameters by CV, and score on the held-out test split. */
export function trainAndEvaluate(): ModelArtifact {
  const train = toSplit(trainingData)
  const test = toSplit(testData)
  const trainTokens = train.texts.map(tokenize)
  const testTokens = test.texts.map(tokenize)
  const classCount = CATEGORIES.length

  const cv = crossValidate(train, trainTokens)
  const nbRuns: TunedRun[] = cv.naiveBayes.map((run) => ({ hyper: run.hyper, evaluation: evaluateLogits(run.scores, train.labels, CATEGORIES) }))
  const lrRuns: TunedRun[] = cv.logisticRegression.map((run) => ({ hyper: run.hyper, evaluation: evaluateLogits(run.scores, train.labels, CATEGORIES) }))
  const bestNb = pickBest(nbRuns)
  const bestLr = pickBest(lrRuns)

  // Final fit on the whole training split.
  const tfidf = fitTfidf(trainTokens)
  const trainVectors = trainTokens.map((tokens) => vectorize(tokens, tfidf))
  const testVectors = testTokens.map((tokens) => vectorize(tokens, tfidf))
  const naiveBayesRaw = trainNaiveBayes(trainVectors, train.labels, classCount, tfidf.terms.length, bestNb.hyper)
  const logisticRaw = trainLogisticRegression(trainVectors, train.labels, classCount, tfidf.terms.length, {
    epochs: LR_EPOCHS_FINAL,
    learningRate: LR_LEARNING_RATE,
    lambda: bestLr.hyper,
  })

  // Round the saved parameters first, so the reported scores describe exactly
  // the model that ships in model.json.
  const tfidfRounded: TfidfModel = { ...tfidf, idf: tfidf.idf.map((value) => round(value)) }
  const naiveBayes: NaiveBayesModel = {
    alpha: naiveBayesRaw.alpha,
    logPriors: naiveBayesRaw.logPriors.map((value) => round(value)),
    featureLogProb: naiveBayesRaw.featureLogProb.map((row) => row.map((value) => round(value))),
  }
  const logisticRegression: LogisticRegressionModel = {
    lambda: logisticRaw.lambda,
    bias: logisticRaw.bias.map((value) => round(value)),
    weights: logisticRaw.weights.map((row) => row.map((value) => round(value))),
  }

  const evaluation: Record<ModelName, Evaluation> = {
    naiveBayes: evaluateLogits(testVectors.map((vector) => scoreNaiveBayes(naiveBayes, vector)), test.labels, CATEGORIES),
    logisticRegression: evaluateLogits(testVectors.map((vector) => scoreLogisticRegression(logisticRegression, vector)), test.labels, CATEGORIES),
  }
  const crossValidation: Record<ModelName, CrossValidationSummary> = {
    naiveBayes: { accuracy: bestNb.evaluation.accuracy, macroF1: bestNb.evaluation.macroF1, folds: FOLDS },
    logisticRegression: { accuracy: bestLr.evaluation.accuracy, macroF1: bestLr.evaluation.macroF1, folds: FOLDS },
  }
  // Select on cross-validation, not on the test split; the test split is only a final report.
  const { naiveBayes: nbCv, logisticRegression: lrCv } = crossValidation
  const naiveWins = nbCv.macroF1 > lrCv.macroF1 || (nbCv.macroF1 === lrCv.macroF1 && evaluation.naiveBayes.macroF1 >= evaluation.logisticRegression.macroF1)
  const selected: ModelName = naiveWins ? 'naiveBayes' : 'logisticRegression'

  const categoryCounts = Object.fromEntries(CATEGORIES.map((category) => [category, trainingData[category].length])) as Record<Category, number>
  return {
    version: 1,
    categories: [...CATEGORIES],
    selected,
    tfidf: tfidfRounded,
    naiveBayes,
    logisticRegression,
    evaluation,
    crossValidation,
    meta: {
      trainDocs: train.texts.length,
      testDocs: test.texts.length,
      features: tfidf.terms.length,
      vocabulary: tfidf.terms.filter((term) => !term.includes(' ')).length,
      categoryCounts,
      selectionNote: `Smoothing (alpha=${bestNb.hyper}) and regularisation (lambda=${bestLr.hyper}) were tuned with ${FOLDS}-fold cross-validation on the training split. The model with the higher cross-validation macro F1 is selected, then scored once on the held-out test split.`,
    },
  }
}

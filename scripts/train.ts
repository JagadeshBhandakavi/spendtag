import { writeFileSync } from 'node:fs'

import { trainAndEvaluate } from '../src/nlp/train'
import type { ModelName } from '../src/nlp/types'

const artifact = trainAndEvaluate()
const output = new URL('../src/nlp/model.json', import.meta.url)
writeFileSync(output, `${JSON.stringify(artifact)}\n`)

const pct = (value: number) => `${(value * 100).toFixed(1)}%`
const names: ModelName[] = ['naiveBayes', 'logisticRegression']

console.log(`Saved ${output.pathname}`)
console.log(
  `Data: ${artifact.meta.trainDocs} training docs, ${artifact.meta.testDocs} test docs, ${artifact.meta.features} TF-IDF features (${artifact.meta.vocabulary} unigram words + bigrams).`,
)
for (const name of names) {
  const test = artifact.evaluation[name]
  const cv = artifact.crossValidation[name]
  console.log(`${name}: test accuracy ${pct(test.accuracy)}, test macro F1 ${pct(test.macroF1)} | CV macro F1 ${pct(cv.macroF1)}`)
}
console.log(`Selected: ${artifact.selected}`)
for (const item of artifact.evaluation[artifact.selected].perClass) {
  console.log(`  ${item.category.padEnd(14)} P ${pct(item.precision)}  R ${pct(item.recall)}  F1 ${pct(item.f1)}  (n=${item.support})`)
}

import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'

import { CATEGORIES, CATEGORY_INFO } from '../../nlp/categories'
import { artifact } from '../../nlp/classifier'
import { MODEL_NAMES } from '../../nlp/types'
import { cx } from '../lib/cx'
import { percent } from '../lib/format'
import { MODEL_LABELS } from '../lib/models'
import { Lines, Reveal } from './motion'

export function ModelReport() {
  const evaluation = artifact.evaluation[artifact.selected]
  const maxCell = Math.max(1, ...evaluation.confusion.flat())
  const meta = artifact.meta
  const [apiOnline, setApiOnline] = useState(false)

  // The API only exists when a Worker serves the page. A static host has none.
  useEffect(() => {
    fetch('./api/health')
      .then((res) => setApiOnline(res.ok))
      .catch(() => setApiOnline(false))
  }, [])

  return (
    <section id="model" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 pt-28 sm:px-8 sm:pt-36">
      <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-end">
        <div>
          <p className="text-[12.5px] uppercase tracking-[0.18em] text-muted">Model card</p>
          <Lines as="h2" className="mt-4 font-display text-[44px] sm:text-[60px]" lines={['Two models,', 'one pipeline']} />
        </div>
        <Reveal delay={0.1} className="max-w-lg text-pretty text-[16px] leading-relaxed text-muted lg:justify-self-end">
          <p>
            Both models read the same TF-IDF vectors. Naive Bayes adds up the evidence for each tag. Logistic Regression learns one
            weight per word for each tag. We train both, tune them with cross-validation, and ship the one with the higher
            cross-validation macro F1. Both are then scored on the held-out test messages.
          </p>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          {MODEL_NAMES.map((name) => {
            const label = MODEL_LABELS[name]
            const test = artifact.evaluation[name]
            const cv = artifact.crossValidation[name]
            const chosen = artifact.selected === name
            const hyper = name === 'naiveBayes' ? `alpha = ${artifact.naiveBayes.alpha}` : `lambda = ${artifact.logisticRegression.lambda}`
            return (
              <Reveal key={name} className={cx('min-w-0 rounded-card border p-6 sm:p-7', chosen ? 'border-fg bg-surface' : 'border-line bg-surface/60')}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-[28px] leading-none">{label.name}</h3>
                    <p className="mt-2 text-[13px] text-faint">{hyper}</p>
                  </div>
                  {chosen && (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-fg px-3 py-1 text-[12px] font-medium text-bg">
                      <Check className="size-3.5" /> Selected
                    </span>
                  )}
                </div>
                <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{label.blurb}</p>
                <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-5 sm:gap-4">
                  {[
                    [percent(test.accuracy, 1), 'test accuracy'],
                    [percent(test.macroF1, 1), 'test macro F1'],
                    [percent(cv.macroF1, 1), 'CV macro F1'],
                  ].map(([value, caption]) => (
                    <div key={caption}>
                      <dt className="sr-only">{caption}</dt>
                      <dd className="font-display text-[26px] leading-none tabular-nums sm:text-[34px]">{value}</dd>
                      <p className="mt-2 text-[12.5px] text-faint">{caption}</p>
                    </div>
                  ))}
                </dl>
              </Reveal>
            )
          })}
        </div>

        <Reveal delay={0.1} className="min-w-0 rounded-card border border-line bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p className="text-[12px] uppercase tracking-[0.16em] text-faint">Confusion matrix · {MODEL_LABELS[artifact.selected].name}</p>
            <p className="text-[12.5px] text-faint">{meta.testDocs} held-out test messages</p>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[420px] border-separate border-spacing-1 text-[12px]">
              <thead>
                <tr>
                  <th className="w-12" />
                  {CATEGORIES.map((category) => (
                    <th key={category} scope="col" className="pb-1 text-center font-medium text-faint">
                      {CATEGORY_INFO[category].short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CATEGORIES.map((actual, row) => (
                  <tr key={actual}>
                    <th scope="row" className="pr-2 text-right font-medium text-muted">
                      {CATEGORY_INFO[actual].short}
                    </th>
                    {CATEGORIES.map((predicted, column) => {
                      const value = evaluation.confusion[row][column]
                      const diagonal = row === column
                      const ratio = value / maxCell
                      const background = value
                        ? diagonal
                          ? `rgba(47, 59, 255, ${0.1 + 0.75 * ratio})`
                          : `rgba(228, 87, 46, ${0.16 + 0.66 * ratio})`
                        : 'rgba(20, 19, 17, 0.035)'
                      return (
                        <td
                          key={predicted}
                          title={`${actual} tagged as ${predicted}: ${value}`}
                          className="h-9 rounded-[9px] text-center align-middle font-medium tabular-nums"
                          style={{ backgroundColor: background, color: value && ratio > 0.55 ? '#ffffff' : value ? undefined : 'transparent' }}
                        >
                          {value || ''}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] text-muted">
            <span className="flex items-center gap-2">
              <span className="round size-2.5 rounded-full" style={{ backgroundColor: 'rgb(47, 59, 255)' }} /> Correct tag
            </span>
            <span className="flex items-center gap-2">
              <span className="round size-2.5 rounded-full" style={{ backgroundColor: 'rgb(228, 87, 46)' }} /> Misread as another tag
            </span>
            <span className="text-faint">Rows are the true tag. Columns are the predicted tag.</span>
          </div>
        </Reveal>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <Reveal className="min-w-0 rounded-card border border-line bg-surface p-6 sm:p-8">
          <p className="text-[12px] uppercase tracking-[0.16em] text-faint">Training facts</p>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
            {[
              [meta.trainDocs, 'training messages'],
              [meta.testDocs, 'test messages'],
              [meta.features, 'TF-IDF features'],
              [meta.vocabulary, 'unigram words'],
            ].map(([value, caption]) => (
              <div key={caption}>
                <dt className="sr-only">{caption}</dt>
                <dd className="font-display text-[34px] leading-none tabular-nums">{value}</dd>
                <p className="mt-2 text-[13px] text-muted">{caption}</p>
              </div>
            ))}
          </dl>
          <p className="mt-6 border-t border-line pt-5 text-[13.5px] leading-relaxed text-muted">{meta.selectionNote}</p>
          <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
            The dataset is synthetic and made for this demo. For real bank alerts, replace <code className="rounded-[6px] bg-surface-2 px-1.5 py-0.5 text-[12.5px]">src/nlp/dataset.ts</code>{' '}
            with labelled messages and run <code className="rounded-[6px] bg-surface-2 px-1.5 py-0.5 text-[12.5px]">bun run train</code>.
          </p>
        </Reveal>

        {apiOnline && (
        <Reveal delay={0.1} className="min-w-0 rounded-card border border-line bg-surface p-6 sm:p-8">
          <p className="text-[12px] uppercase tracking-[0.16em] text-faint">Use the API</p>
          <p className="mt-3 text-[14px] leading-relaxed text-muted">
            The same model runs in the Worker. Send one message with <code className="rounded-[6px] bg-surface-2 px-1.5 py-0.5 text-[12.5px]">text</code>, or up to 50
            messages with <code className="rounded-[6px] bg-surface-2 px-1.5 py-0.5 text-[12.5px]">messages</code>.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-[16px] bg-fg p-5 text-[12.5px] leading-relaxed text-bg/85">
            <code>{`curl -X POST /api/classify \\\n  -H 'content-type: application/json' \\\n  -d '{"text":"Rs 450 debited to SWIGGY via UPI"}'`}</code>
          </pre>
          <pre className="mt-3 overflow-x-auto rounded-[16px] border border-line bg-bg p-5 text-[12.5px] leading-relaxed text-muted">
            <code>{`{\n  "model": "${artifact.selected}",\n  "predictions": [{\n    "category": "Food",\n    "confidence": 0.99,\n    "signals": [{ "term": "swiggy", "weight": 1.2 }]\n  }]\n}`}</code>
          </pre>
          <p className="mt-3 text-[13px] text-faint">GET /api/model returns the metrics and categories shown on this page.</p>
        </Reveal>
        )}
      </div>
    </section>
  )
}

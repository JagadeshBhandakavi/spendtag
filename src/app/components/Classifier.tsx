import { RotateCcw, Sparkles } from 'lucide-react'

import { CATEGORIES, CATEGORY_INFO, type Category } from '../../nlp/categories'
import { artifact, type Analysis, type Prediction } from '../../nlp/classifier'
import { MODEL_NAMES, type ModelName } from '../../nlp/types'
import { CATEGORY_ICONS } from '../lib/categoryIcons'
import { cx } from '../lib/cx'
import { percent } from '../lib/format'
import { MODEL_LABELS } from '../lib/models'

const EXAMPLES = CATEGORIES.map((category) => ({ category, text: CATEGORY_INFO[category].example }))

interface ClassifierProps {
  text: string
  onTextChange: (value: string) => void
  model: ModelName
  onModelChange: (value: ModelName) => void
  analyses: Analysis[]
  activeIndex: number
  onSelect: (index: number) => void
}

export function Classifier({ text, onTextChange, model, onModelChange, analyses, activeIndex, onSelect }: ClassifierProps) {
  const active = analyses[activeIndex]

  // How many messages landed in each tag, for the batch header.
  const counts = new Map<Category, number>()
  for (const analysis of analyses) {
    const category = analysis.prediction!.category
    counts.set(category, (counts.get(category) ?? 0) + 1)
  }
  const tally = CATEGORIES.filter((category) => counts.has(category)).map((category) => ({ category, count: counts.get(category)! }))
  if (tally.length > 1) tally.sort((a, b) => b.count - a.count)

  return (
    <section id="classifier" className="relative z-10 mx-auto max-w-[1400px] scroll-mt-24 px-5 sm:px-8">
      <div className="overflow-hidden rounded-card border border-line bg-surface shadow-[0_1px_0_rgba(20,19,17,0.04)]">
        <div className="grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
          {/* Input side */}
          <div className="flex flex-col gap-6 border-b border-line p-6 sm:p-8 lg:border-b-0 lg:border-r">
            <div>
              <p className="text-[12px] uppercase tracking-[0.16em] text-faint">Try an example</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {EXAMPLES.map((example) => {
                  const selected = text === example.text
                  return (
                    <button
                      key={example.category}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onTextChange(example.text)}
                      className={cx(
                        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] transition-colors',
                        selected ? 'border-fg bg-fg text-bg' : 'border-line-strong text-muted hover:border-fg hover:text-fg',
                      )}
                    >
                      <span
                        className="round size-1.5 rounded-full"
                        style={{ backgroundColor: selected ? 'var(--color-bg)' : CATEGORY_INFO[example.category].color }}
                      />
                      {example.category}
                    </button>
                  )
                })}
              </div>
            </div>

            <label className="flex flex-1 flex-col gap-2">
              <span className="text-[12px] uppercase tracking-[0.16em] text-faint">Transaction SMS or description</span>
              <textarea
                value={text}
                onChange={(event) => onTextChange(event.target.value)}
                spellCheck={false}
                rows={6}
                placeholder="Paste an SMS here. Add one message per line to tag a batch."
                className="min-h-[170px] w-full flex-1 resize-y rounded-control border border-line-strong bg-bg p-4 text-[15px] leading-relaxed placeholder:text-faint transition-colors focus:border-fg focus:outline-none"
              />
            </label>

            <div>
              <p className="text-[12px] uppercase tracking-[0.16em] text-faint">Model</p>
              <div className="mt-2 grid grid-cols-2 gap-1 rounded-control bg-surface-2 p-1">
                {MODEL_NAMES.map((name) => {
                  const isActive = name === model
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onModelChange(name)}
                      className={cx(
                        'rounded-[10px] px-3 py-2 text-left transition-all',
                        isActive ? 'bg-bg shadow-[0_1px_2px_rgba(20,19,17,0.1)]' : 'hover:bg-bg/50',
                      )}
                    >
                      <span className={cx('block text-[13.5px] font-medium', isActive ? 'text-fg' : 'text-muted')}>{MODEL_LABELS[name].name}</span>
                      <span className="mt-0.5 block text-[12px] tabular-nums text-faint">{percent(artifact.evaluation[name].accuracy, 1)} test accuracy</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex items-start justify-between gap-4 text-[13px] text-muted">
              <p className="leading-relaxed">One message per line for a batch. Amounts, dates, times and card numbers are ignored.</p>
              {text && (
                <button type="button" onClick={() => onTextChange('')} className="link-draw inline-flex shrink-0 items-center gap-1.5 hover:text-fg">
                  <RotateCcw className="size-3.5" /> Clear
                </button>
              )}
            </div>
          </div>

          {/* Result side */}
          <div className="flex flex-col bg-fg p-6 text-bg sm:p-8">
            {analyses.length === 0 || !active ? (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center">
                <span className="grid size-12 place-items-center rounded-[16px] bg-bg/10 text-bg/70">
                  <Sparkles className="size-5" strokeWidth={1.8} />
                </span>
                <p className="font-display mt-5 text-[32px] leading-none">Waiting for a message</p>
                <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-bg/50">Type an SMS or pick an example. The tag and its confidence will appear here.</p>
              </div>
            ) : analyses.length === 1 ? (
              <PredictionDetail prediction={active.prediction!} />
            ) : (
              <>
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[12px] uppercase tracking-[0.16em] text-bg/40">Batch result</p>
                    <p className="font-display mt-1.5 text-[32px] leading-none">{analyses.length} transactions</p>
                  </div>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-bg/60">
                    {tally.map(({ category, count }) => (
                      <li key={category} className="flex items-center gap-1.5">
                        <span className="round size-2 rounded-full" style={{ backgroundColor: CATEGORY_INFO[category].color }} />
                        {count} {category}
                      </li>
                    ))}
                  </ul>
                </div>

                <ul className="mt-6 max-h-[280px] divide-y divide-bg/10 overflow-y-auto border-y border-bg/10 pr-1">
                  {analyses.map((analysis, index) => {
                    const prediction = analysis.prediction!
                    const info = CATEGORY_INFO[prediction.category]
                    const Icon = CATEGORY_ICONS[prediction.category]
                    const isActive = index === activeIndex
                    return (
                      <li key={`${index}-${prediction.text}`}>
                        <button
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => onSelect(index)}
                          className={cx(
                            'grid w-full grid-cols-[1fr_auto] items-center gap-3 py-3 text-left text-[13.5px] transition-colors sm:grid-cols-[1fr_auto_auto]',
                            isActive ? 'text-bg' : 'text-bg/60 hover:text-bg',
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span className={cx('round size-1.5 shrink-0 rounded-full', isActive ? 'bg-bg' : 'bg-transparent')} />
                            <span className={cx('truncate', isActive && 'font-medium')}>{prediction.text}</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-bg/10 px-2.5 py-1 text-[12px] font-medium">
                            <Icon className="size-3.5" style={{ color: info.color }} />
                            {prediction.category}
                          </span>
                          <span className="w-9 text-right text-[12px] tabular-nums text-bg/45">{percent(prediction.confidence)}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>

                {active.prediction && (
                  <div className="mt-6">
                    <PredictionDetail prediction={active.prediction} compact />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function PredictionDetail({ prediction, compact = false }: { prediction: Prediction; compact?: boolean }) {
  const info = CATEGORY_INFO[prediction.category]
  const Icon = CATEGORY_ICONS[prediction.category]
  const uncertain = prediction.tokens.length > 0 && prediction.confidence < 0.6

  return (
    <div className="flex h-full flex-col">
      <p className="text-[12px] uppercase tracking-[0.16em] text-bg/40">{compact ? 'Selected transaction' : 'Tagged as'}</p>

      <div className="mt-4 flex items-end justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-[18px] sm:size-16" style={{ backgroundColor: info.color }}>
            <Icon className="size-7 text-white" strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <p className="font-display text-[clamp(34px,4.4vw,56px)] leading-none">{prediction.category}</p>
            <p className="mt-2 text-[13.5px] leading-snug text-bg/50">{info.description}</p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-display text-[42px] leading-none tabular-nums sm:text-[54px]">{percent(prediction.confidence)}</p>
          <p className="mt-1.5 text-[12px] text-bg/45">confidence</p>
        </div>
      </div>

      {compact && <p className="mt-5 truncate rounded-[12px] bg-bg/[0.06] px-3.5 py-2.5 text-[13px] text-bg/70">{prediction.text}</p>}

      <ul className={cx('flex flex-col gap-2.5', compact ? 'mt-5' : 'mt-8')}>
        {prediction.ranked.map(({ category, probability }) => (
          <li key={category} className="grid grid-cols-[96px_1fr_48px] items-center gap-3 text-[13px]">
            <span className="flex items-center gap-2 text-bg/80">
              <span className="round size-2 rounded-full" style={{ backgroundColor: CATEGORY_INFO[category].color }} />
              {category}
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-bg/10">
              <span
                className="block h-full rounded-full transition-[width] duration-500"
                style={{ width: `${Math.max(1, probability * 100)}%`, backgroundColor: CATEGORY_INFO[category].color }}
              />
            </span>
            <span className="text-right tabular-nums text-bg/55">{percent(probability, 1)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-7 border-t border-bg/10 pt-5">
        <p className="text-[12px] uppercase tracking-[0.16em] text-bg/40">Strongest signals</p>
        {prediction.signals.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {prediction.signals.map((signal) => (
              <li key={signal.term} className="rounded-[10px] bg-bg/10 px-2.5 py-1 text-[12.5px] text-bg/85">
                {signal.term}
                <span className="ml-1.5 tabular-nums text-bg/45">+{signal.weight.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[13px] text-bg/50">No clear signal words. Add a merchant name or a few more details.</p>
        )}
        {uncertain && <p className="mt-4 text-[12.5px] text-bg/45">Low confidence. Treat this tag as a guess.</p>}
      </div>

      <details className="mt-5 text-[13px] text-bg/55">
        <summary className="cursor-pointer select-none transition-colors hover:text-bg">Cleaned tokens</summary>
        <p className="mt-2 leading-relaxed text-bg/45">
          {prediction.tokens.length ? prediction.tokens.join(' · ') : 'Nothing left after removing amounts, dates and filler words.'}
        </p>
      </details>
    </div>
  )
}

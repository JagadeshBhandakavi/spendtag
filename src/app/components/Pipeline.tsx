import type { ReactNode } from 'react'

import { CATEGORY_INFO } from '../../nlp/categories'
import type { Analysis } from '../../nlp/classifier'
import { percent } from '../lib/format'
import { Lines, Reveal } from './motion'

interface TraceContext {
  analysis?: Analysis
  maxTerm: number
}

interface Step {
  number: string
  title: string
  copy: string
  render: (context: TraceContext) => ReactNode
}

function MissingTrace() {
  return <p className="text-[13px] leading-relaxed text-faint">Type a message in the classifier to see this step.</p>
}

function EmptyTrace({ children }: { children: ReactNode }) {
  return <p className="text-[13px] text-faint">{children}</p>
}

function MeterRow({
  label,
  value,
  width,
  color = 'rgba(20, 19, 17, 0.7)',
}: {
  label: string
  value: string
  width: number
  color?: string
}) {
  return (
    <li>
      <span className="flex items-baseline justify-between gap-3 text-[12.5px]">
        <span className="truncate text-fg/85">{label}</span>
        <span className="shrink-0 tabular-nums text-faint">{value}</span>
      </span>
      <span className="mt-1 block h-1 overflow-hidden rounded-full bg-surface-2">
        <span className="block h-full rounded-full" style={{ width: `${width}%`, backgroundColor: color }} />
      </span>
    </li>
  )
}

const STEPS: Step[] = [
  {
    number: '01',
    title: 'Clean',
    copy: 'Lowercase the text. Remove amounts, dates, times, URLs and reference numbers. Expand bank shorthand, then drop filler words.',
    render: ({ analysis }) => {
      const tokens = analysis?.prediction?.tokens
      if (!tokens) return <MissingTrace />
      if (tokens.length === 0) return <EmptyTrace>Nothing left after cleaning.</EmptyTrace>
      return (
        <div className="flex flex-wrap gap-1.5">
          {tokens.map((token, index) => (
            <span key={`${token}-${index}`} className="rounded-[8px] bg-surface px-2 py-1 text-[12.5px] text-fg/85 ring-1 ring-line">
              {token}
            </span>
          ))}
        </div>
      )
    },
  },
  {
    number: '02',
    title: 'Weigh',
    copy: 'Build word and word-pair features. TF-IDF raises rare, useful terms, lowers common ones, and scales each message to unit length.',
    render: ({ analysis, maxTerm }) => {
      const terms = analysis?.terms
      if (!terms) return <MissingTrace />
      if (terms.length === 0) return <EmptyTrace>No known terms in this message.</EmptyTrace>
      return (
        <ul className="flex flex-col gap-2.5">
          {terms.slice(0, 6).map((term) => (
            <MeterRow key={term.term} label={term.term} value={term.value.toFixed(2)} width={Math.min(100, (term.value / maxTerm) * 100)} />
          ))}
        </ul>
      )
    },
  },
  {
    number: '03',
    title: 'Score',
    copy: 'The vector goes into the selected model. It returns one probability for each of the seven tags.',
    render: ({ analysis }) => {
      const ranked = analysis?.prediction?.ranked
      if (!ranked) return <MissingTrace />
      return (
        <ul className="flex flex-col gap-2.5">
          {ranked.slice(0, 3).map(({ category, probability }) => (
            <MeterRow
              key={category}
              label={category}
              value={percent(probability, 1)}
              width={Math.max(2, probability * 100)}
              color={CATEGORY_INFO[category].color}
            />
          ))}
        </ul>
      )
    },
  },
  {
    number: '04',
    title: 'Tag',
    copy: 'The top tag becomes the label. The words with the highest positive pull show why the model chose it.',
    render: ({ analysis }) => {
      const prediction = analysis?.prediction
      if (!prediction) return <MissingTrace />
      const color = CATEGORY_INFO[prediction.category].color
      return (
        <div>
          <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[13px] font-medium" style={{ backgroundColor: `${color}1a`, color }}>
            <span className="round size-1.5 rounded-full" style={{ backgroundColor: color }} />
            {prediction.category}
          </span>
          {prediction.signals.length > 0 ? (
            <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
              Top pull: {prediction.signals.slice(0, 3).map((signal) => `${signal.term} (+${signal.weight.toFixed(2)})`).join(', ')}
            </p>
          ) : (
            <p className="mt-3 text-[12.5px] text-faint">No strong signal words.</p>
          )}
        </div>
      )
    },
  },
]

export function Pipeline({ analysis }: { analysis?: Analysis }) {
  const maxTerm = Math.max(1, ...(analysis?.terms ?? []).map((term) => term.value))

  return (
    <section id="how" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 pt-28 sm:px-8 sm:pt-36">
      <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-end">
        <div>
          <p className="text-[12.5px] uppercase tracking-[0.18em] text-muted">Pipeline</p>
          <Lines as="h2" className="mt-4 font-display text-[44px] sm:text-[60px]" lines={['From raw SMS', 'to one tag']} />
        </div>
        <Reveal delay={0.1} className="max-w-lg text-pretty text-[16px] leading-relaxed text-muted lg:justify-self-end">
          <p>
            The trace below follows the transaction you selected in the classifier. Each card shows one step on your text, so you can see
            where the tag comes from.
          </p>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STEPS.map((step) => (
          <Reveal key={step.number} className="flex flex-col rounded-card border border-line bg-surface p-6">
            <div className="flex items-baseline gap-3">
              <span className="text-[13px] tabular-nums text-faint">{step.number}</span>
              <h3 className="font-display text-[28px] leading-none">{step.title}</h3>
            </div>
            <p className="mt-3 text-[14px] leading-relaxed text-muted">{step.copy}</p>
            <div className="mt-6 flex-1 rounded-[16px] border border-line bg-bg p-4">{step.render({ analysis, maxTerm })}</div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

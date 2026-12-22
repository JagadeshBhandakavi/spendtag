import { CATEGORIES, CATEGORY_INFO } from '../../nlp/categories'
import { artifact } from '../../nlp/classifier'
import { CATEGORY_ICONS } from '../lib/categoryIcons'
import { percent } from '../lib/format'
import { Lines, Reveal } from './motion'

export function CategoryList() {
  const evaluation = artifact.evaluation[artifact.selected]
  const f1ByCategory = new Map(evaluation.perClass.map((item) => [item.category, item.f1]))

  return (
    <section id="categories" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 pt-28 sm:px-8 sm:pt-36">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div>
          <p className="text-[12.5px] uppercase tracking-[0.18em] text-muted">Categories</p>
          <Lines as="h2" className="mt-4 font-display text-[44px] sm:text-[60px]" lines={['Seven tags,', 'one model']} />
          <Reveal delay={0.1} className="mt-6 max-w-sm text-pretty text-[16px] leading-relaxed text-muted">
            <p>
              Each tag has its own vocabulary: merchants, services and the words around them. The model learns these words from labelled
              alerts. A new shop or cab company lands in the right place when the message reads like ones it has seen.
            </p>
            <p className="mt-4">The score beside each tag is its F1 on the held-out test messages.</p>
          </Reveal>
        </div>

        <Reveal delay={0.15}>
          <ul className="border-t border-line">
            {CATEGORIES.map((category) => {
              const info = CATEGORY_INFO[category]
              const Icon = CATEGORY_ICONS[category]
              return (
                <li key={category} className="grid grid-cols-[44px_1fr] items-start gap-4 border-b border-line py-6 sm:grid-cols-[52px_1fr_auto] sm:gap-6">
                  <span
                    className="grid size-11 place-items-center rounded-[15px] sm:size-[52px]"
                    style={{ backgroundColor: `${info.color}1a`, color: info.color }}
                  >
                    <Icon className="size-5 sm:size-6" strokeWidth={1.8} />
                  </span>
                  <div>
                    <h3 className="font-display text-[26px] leading-none sm:text-[30px]">{category}</h3>
                    <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{info.description}</p>
                    <p className="mt-2 text-[13px] text-faint">Looks for: {info.clues.join(', ')}</p>
                  </div>
                  <div className="col-start-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] tabular-nums text-muted sm:col-start-3 sm:flex-col sm:items-end sm:gap-1 sm:pt-1">
                    <span>{artifact.meta.categoryCounts[category]} training examples</span>
                    <span>{percent(f1ByCategory.get(category) ?? 0, 1)} test F1</span>
                  </div>
                </li>
              )
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}

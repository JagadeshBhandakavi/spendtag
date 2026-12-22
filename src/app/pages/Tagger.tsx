import { useMemo, useState } from 'react'

import { CATEGORY_INFO } from '../../nlp/categories'
import { analyzeLines, artifact } from '../../nlp/classifier'
import type { ModelName } from '../../nlp/types'
import { CategoryList } from '../components/CategoryList'
import { Classifier } from '../components/Classifier'
import { Footer } from '../components/Footer'
import { ModelReport } from '../components/ModelReport'
import { Pipeline } from '../components/Pipeline'
import { TopBar } from '../components/TopBar'
import { Lines, Reveal } from '../components/motion'
import { percent } from '../lib/format'

export function Tagger() {
  const [text, setText] = useState(CATEGORY_INFO.Food.example)
  const [model, setModel] = useState<ModelName>(artifact.selected)
  const [selected, setSelected] = useState(0)

  const analyses = useMemo(() => analyzeLines(text, model), [text, model])
  const activeIndex = analyses.length ? Math.min(selected, analyses.length - 1) : 0
  const active = analyses[activeIndex]
  const best = artifact.evaluation[artifact.selected]
  const examples = artifact.meta.trainDocs + artifact.meta.testDocs

  return (
    <>
      <TopBar />
      <main>
        <section id="top" className="relative overflow-hidden pt-28 sm:pt-32">
          <HeroField />
          <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
            <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-end lg:gap-12">
              <div>
                <Reveal>
                  <p className="text-[12.5px] uppercase tracking-[0.18em] text-muted">NLP demo · SMS and bank alerts</p>
                </Reveal>
                <Lines
                  as="h1"
                  className="mt-5 font-display text-[clamp(48px,6.4vw,104px)]"
                  lines={['Every payment,', <>neatly <span className="text-accent">tagged</span>.</>]}
                />
              </div>
              <Reveal delay={0.25} className="max-w-md lg:pb-2">
                <p className="text-pretty text-[17px] leading-relaxed text-muted sm:text-[18px]">
                  Paste a transaction SMS or a bank description. The model strips the noise, weighs the words with TF-IDF, and sorts it
                  into one of seven categories. It also shows the words that made it decide.
                </p>
                <div className="mt-6 flex flex-wrap gap-2 text-[13px] text-muted">
                  <span className="rounded-full border border-line bg-surface px-3 py-1">Runs in your browser</span>
                  <span className="rounded-full border border-line bg-surface px-3 py-1">{percent(best.accuracy, 1)} test accuracy</span>
                  <span className="rounded-full border border-line bg-surface px-3 py-1">{examples} labelled examples</span>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        <div className="mt-10 sm:mt-14">
          <Classifier
            text={text}
            onTextChange={(value) => {
              setText(value)
              setSelected(0)
            }}
            model={model}
            onModelChange={setModel}
            analyses={analyses}
            activeIndex={activeIndex}
            onSelect={setSelected}
          />
        </div>

        <CategoryList />
        <Pipeline analysis={active} />
        <ModelReport />
      </main>
      <Footer />
    </>
  )
}

// Soft colour fields behind the headline, fading into the paper. Kept light so
// the classifier card below stays the focus.
function HeroField() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,#000_30%,transparent_92%)]">
      <div className="round absolute -top-[55%] right-[-10%] h-[100%] w-[62%] rounded-full bg-[radial-gradient(closest-side,rgb(47_59_255/0.22),transparent)] blur-3xl" />
      <div className="round absolute -top-[40%] left-[-14%] h-[90%] w-[58%] rounded-full bg-[radial-gradient(closest-side,rgb(255_106_61/0.2),transparent)] blur-3xl" />
      <div className="round absolute top-[5%] left-[34%] h-[70%] w-[46%] rounded-full bg-[radial-gradient(closest-side,rgb(255_196_120/0.24),transparent)] blur-3xl" />
      <div className="grain absolute inset-0" />
    </div>
  )
}

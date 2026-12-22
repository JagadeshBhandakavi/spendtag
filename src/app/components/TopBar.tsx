import { Tag } from 'lucide-react'

export function TopBar() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-line/70 bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 sm:px-8">
        <a href="#top" className="flex items-center gap-2.5 text-[16px] font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-[9px] bg-fg text-bg">
            <Tag className="size-3.5" strokeWidth={2} />
          </span>
          SpendTag
        </a>
        <nav className="flex items-center gap-4 text-[13.5px] text-muted sm:gap-7">
          <a className="link-draw transition-colors hover:text-fg" href="#classifier">
            Classifier
          </a>
          <a className="link-draw transition-colors hover:text-fg" href="#categories">
            Categories
          </a>
          <a className="link-draw hidden transition-colors hover:text-fg sm:inline" href="#how">
            How it works
          </a>
          <a className="link-draw transition-colors hover:text-fg" href="#model">
            Model
          </a>
        </nav>
      </div>
    </header>
  )
}

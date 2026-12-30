import type { ReactNode } from 'react'
import type { AppId } from '../lib/windows'
import { Lights } from './Window'

/* Toolbar and sidebar parts that several windows share. */

/** A toolbar button. */
export function Tool({ label, on, small, children, ...rest }: { label: string; on?: boolean; small?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={on}
      {...rest}
      className={`grid shrink-0 place-items-center rounded-[6px] text-white/80 transition-colors enabled:hover:text-white disabled:cursor-default disabled:text-white/25 ${small ? 'h-6 w-8' : 'size-7 enabled:hover:bg-white/8'} ${on ? 'bg-white/18 text-white' : ''}`}
    >
      {children}
    </button>
  )
}

/** The see-through column on the left, with the round window buttons on top. */
export function Sidebar({ id, label, children }: { id: AppId; label: string; children: ReactNode }) {
  return (
    <aside className="flex w-[164px] shrink-0 flex-col border-r border-black/40">
      <div data-bar className="flex h-[52px] shrink-0 cursor-grab items-center px-5"><Lights id={id} /></div>
      <nav aria-label={label} className="scroll min-h-0 flex-1 px-2.5 pb-3">{children}</nav>
    </aside>
  )
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-3">
      <h3 className="mb-0.5 px-2 text-[11px] font-semibold leading-5 text-white/50">{title}</h3>
      {children}
    </section>
  )
}

export function Row({ on = false, href, onClick, children }: { on?: boolean; href?: string; onClick?: () => void; children: ReactNode }) {
  const look = `flex h-7 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] text-white/90 transition-colors ${on ? 'bg-white/16' : 'hover:bg-white/7'}`
  if (!href) return <button type="button" aria-current={on || undefined} onClick={onClick} className={look}>{children}</button>
  return <a href={href} {...(href.startsWith('mailto') ? {} : { target: '_blank', rel: 'noreferrer' })} className={look}>{children}</a>
}

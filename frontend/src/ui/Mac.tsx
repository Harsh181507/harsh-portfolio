import { useEffect, useRef, useState, type ReactNode } from 'react'
import { usePhone } from '../lib/screen'
import type { AppId } from '../lib/windows'
import { Cross, Search } from './icons'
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
      className={`grid shrink-0 place-items-center rounded-[6px] text-white/80 transition-colors enabled:hover:text-white disabled:cursor-default disabled:text-white/25 ${small ? 'h-6 w-8' : 'size-7 enabled:hover:bg-white/8 phone:size-10 phone:rounded-lg phone:enabled:active:bg-white/15'} ${on ? 'bg-white/18 text-white' : ''}`}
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

/* ---------- the same on a phone ---------- */

/** Scrolls a row sideways until one of its parts is in the middle. */
export function center(part: HTMLElement | null | undefined) {
  const row = part?.closest<HTMLElement>('.row')
  row?.scrollTo({ left: part!.offsetLeft - (row.clientWidth - part!.offsetWidth) / 2, behavior: 'smooth' })
}

/** The sidebar, laid down into one row under the title. */
export function Pills({ label, children }: { label: string; children: ReactNode }) {
  return <nav aria-label={label} className="shrink-0 border-b border-black/50 bg-[#2b2b2e] pb-2.5"><div className="row gap-1.5 px-3">{children}</div></nav>
}

export function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  const pill = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (on) center(pill.current)
  }, [on])
  return (
    <button
      ref={pill}
      type="button"
      aria-current={on || undefined}
      onClick={onClick}
      className={`relative flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-medium transition-colors after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] ${on ? 'bg-[#0a6ce0] text-white' : 'bg-white/10 text-white/85 active:bg-white/20'}`}
    >
      {children}
    </button>
  )
}

/** The search field of a toolbar. A phone shows a button until it is needed, and then covers the title with it. */
export function Find({ label, value, onChange }: { label: string; value: string; onChange: (text: string) => void }) {
  const tall = usePhone() === 'tall'
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    // choosing a folder ends the search
    if (!value && document.activeElement !== input.current) setOpen(false)
  }, [value])
  if (tall && !open) return <Tool label={label} onClick={() => setOpen(true)}><Search className="size-[18px]" /></Tool>
  return (
    <div className="relative tall:absolute tall:inset-y-0 tall:left-[92px] tall:right-2.5 tall:flex tall:items-center tall:bg-[#2b2b2e]">
      <Search className="pointer-events-none absolute left-2 top-[7px] size-3.5 text-white/55 tall:left-3 tall:top-4 tall:size-4" />
      <input
        ref={input}
        autoFocus={tall}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => !value && setOpen(false)}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' || !value) return
          e.stopPropagation() // the first Escape empties the field, the next one closes the window
          onChange('')
        }}
        aria-label={label}
        placeholder="Search"
        spellCheck={false}
        enterKeyHint="search"
        className="h-7 w-[132px] rounded-[7px] border border-white/10 bg-black/25 pl-7 pr-6 text-[12px] text-white outline-none placeholder:text-white/50 focus:border-[#0a84ff] focus:ring-2 focus:ring-[#0a84ff]/40 tall:h-9 tall:w-full tall:rounded-[10px] tall:pl-9 tall:pr-10 tall:text-[16px]"
      />
      {(value || tall) && (
        <button
          type="button"
          aria-label={value ? 'Clear search' : 'Close search'}
          onClick={() => {
            onChange('')
            setOpen(false)
          }}
          className="absolute right-1.5 top-1.5 grid size-4 place-items-center rounded-full bg-white/25 text-black/80 after:absolute after:-inset-2.5 after:content-[''] hover:bg-white/40 tall:right-3 tall:top-3.5 tall:size-5"
        >
          <Cross className="size-2.5" strokeWidth={3.4} />
        </button>
      )}
    </div>
  )
}

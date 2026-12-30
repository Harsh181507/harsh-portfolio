import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { inside, items, LINKS, TAGS, TITLES, type FolderId, type Item } from '../lib/files'
import { profile, RESUME } from '../lib/profile'
import { useWindows } from '../lib/windows'
import { FileIcon } from '../ui/FileIcon'
import { Paper, Right, Spark } from '../ui/icons'
import { Initials } from '../ui/Initials'
import { TrafficLights } from '../ui/Window'
import { AskPanel } from './Ask'
import { Dot, Preview } from './Preview'

const FOLDERS: FolderId[] = ['experience', 'projects', 'skills', 'education']

/** Phones get the same files as one page. A file opens in a sheet, the chat in a window over the page. */
export function Mobile() {
  const [open, setOpen] = useState<string | null>(null)
  const close = () => setOpen(null)
  const file = items.find((i) => i.id === open)
  return (
    <div className="min-h-dvh bg-[#1a1a1c] font-win">
      <main className="px-5 pb-32 pt-8">
        <div className="flex items-center gap-4">
          <Initials className="size-16 text-[22px]" />
          <div className="min-w-0">
            <h1 className="text-[22px] font-semibold leading-[27.5px] tracking-[-0.44px] text-white/95">{profile.name}</h1>
            <p className="mt-1 text-[13px] leading-[18px] text-white/60">{profile.headline} · Final year at VIT-AP</p>
          </div>
        </div>
        <p className="mt-5 text-[14px] leading-[22px] text-white/75">{profile.summary}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {[{ label: 'Resume', icon: Paper, href: RESUME }, ...LINKS].map(({ label, icon: Icon, href }) => (
            <a
              key={label}
              href={href}
              {...(href!.startsWith('mailto') ? {} : { target: '_blank', rel: 'noreferrer' })}
              className="flex h-10 items-center gap-1.5 rounded-[10px] bg-white/8 px-3.5 text-[13px] font-medium active:bg-white/15"
            >
              <Icon className="size-4 opacity-85" />{label}
            </a>
          ))}
        </div>
        {FOLDERS.map((id) => (
          <section key={id}>
            <h2 className="mb-2 mt-8 pl-1 text-[13px] font-semibold leading-5 text-white/60">{TITLES[id]}</h2>
            <ul className="overflow-hidden rounded-xl bg-white/[0.06]">
              {inside(id).map((i) => <Row key={i.id} i={i} onClick={() => setOpen(i.id)} />)}
            </ul>
          </section>
        ))}
      </main>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen('ask')}
          className="fixed bottom-8 left-1/2 z-40 flex h-[46px] -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-white/10 px-6 text-[13px] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_8px_24px_rgba(0,0,0,0.4)] backdrop-blur-[12px]"
        >
          <Spark className="size-[18px] text-[#FEBC2E] opacity-90" />Ask Me
        </button>
      )}
      {open === 'ask' && (
        <Overlay label="Ask Me" onClose={close} className="grid place-items-center p-3 backdrop-blur-md" box="rise h-[min(500px,100dvh-24px)] max-w-[400px] rounded-xl border border-white/10 bg-[#1c1c1e] font-ui shadow-2xl">
          <AskPanel lights={<TrafficLights onClose={close} />} />
        </Overlay>
      )}
      {file && (
        <Overlay label={file.name} onClose={close} className="flex items-end" box="sheet max-h-[88dvh] rounded-t-2xl bg-[#242427] pb-[env(safe-area-inset-bottom)]">
          <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-white/8 pl-4 pr-2">
            <span className="truncate text-[15px] font-semibold text-white/95">{file.name}</span>
            <button type="button" onClick={close} className="h-11 px-2.5 text-[15px] font-semibold text-[#4aa3ff]">Done</button>
          </header>
          <Preview item={file} big />
        </Overlay>
      )}
    </div>
  )
}

function Row({ i, onClick }: { i: Item; onClick: () => void }) {
  return (
    <li className="border-t border-white/8 first:border-0">
      <button type="button" onClick={onClick} className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left -outline-offset-2 active:bg-white/8">
        <span className="grid w-10 shrink-0 place-items-center"><FileIcon item={i} size={36} /></span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[15px] font-medium leading-5 text-white/95">{i.name}{i.tags.map((t) => <Dot key={t} color={TAGS[t]} />)}</span>
          <span className="line-clamp-2 text-[12.5px] leading-[18px] text-white/60">{i.line}</span>
        </span>
        <Right aria-hidden className="size-4 shrink-0 text-white/35" />
      </button>
    </li>
  )
}

/** Dims the page, keeps it still, and closes on Escape or a tap outside. */
function Overlay({ label, onClose, className, box, children }: { label: string; onClose: () => void; className: string; box: string; children: ReactNode }) {
  const { state } = useWindows()
  const ref: RefObject<HTMLElement | null> = useRef(null)
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = ''
      back?.focus?.({ preventScroll: true })
    }
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !state.picture && onClose()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })
  return (
    <div onClick={(e) => e.target === e.currentTarget && onClose()} className={`fixed inset-0 z-50 h-dvh bg-black/50 ${className}`}>
      <section ref={ref} role="dialog" aria-modal aria-label={label} tabIndex={-1} className={`flex w-full flex-col overflow-hidden outline-none ${box}`}>
        {children}
      </section>
    </div>
  )
}

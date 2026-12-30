import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import type { Place } from '../lib/files'
import { project, RESUME } from '../lib/profile'
import { front, useWindows, type AppId } from '../lib/windows'
import { Info, Mark, Search, Wifi } from '../ui/icons'
import { follow } from '../ui/Window'
import { AskWindow } from './Ask'
import { BrowserWindow } from './Browser'
import { ContactWindow } from './Contact'
import { FinderWindow } from './Finder'
import { GalleryWindow } from './Gallery'
import { TerminalWindow } from './Terminal'

export function Desktop({ online }: { online: boolean | null }) {
  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-[#0a1480] bg-cover bg-center" style={{ backgroundImage: 'url(/images/wallpaper.webp)' }}>
      <MenuBar online={online} />
      <main>
        <Hero />
        <Icons />
        <FinderWindow />
        <BrowserWindow />
        <GalleryWindow />
        <ContactWindow />
        <TerminalWindow />
        <AskWindow />
      </main>
      <Dock />
    </div>
  )
}

/* ---------- menu bar ---------- */

const clock = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })

function useClock() {
  const [now, setNow] = useState(() => clock.format(new Date()))
  useEffect(() => {
    const t = setInterval(() => setNow(clock.format(new Date())), 5000)
    return () => clearInterval(t)
  }, [])
  return now
}

function MenuBar({ online }: { online: boolean | null }) {
  const { dispatch } = useWindows()
  const open = (id: AppId, place?: Place) => () => dispatch({ type: 'open', id, place })
  const item = "relative transition-opacity hover:opacity-70 after:absolute after:-inset-x-2 after:-inset-y-3.5 after:content-['']"
  const status = online === null ? 'Checking the AI' : online ? 'The AI is online' : 'The AI is offline'
  return (
    <header className="absolute inset-x-0 top-0 z-[1000] flex h-[50px] items-center justify-between bg-[rgba(30,30,40,0.4)] px-4 text-[13px] leading-[19.5px]">
      <nav aria-label="Menu" className="flex items-center gap-4">
        <button type="button" aria-label="About Harsh" onClick={open('finder', 'home')} className={`${item} mr-1`}>
          <Mark className="h-[23px] w-[19px]" />
        </button>
        <button type="button" onClick={open('finder', 'home')} className={`${item} font-semibold`}>Harsh's Portfolio</button>
        <button type="button" onClick={open('finder', 'projects')} className={item}>Projects</button>
        <button type="button" onClick={open('contact')} className={item}>Contact</button>
        <a href={RESUME} target="_blank" rel="noreferrer" className={item}>Resume</a>
      </nav>
      <div className="flex items-center gap-4">
        <span role="img" aria-label={status} title={status}>
          <Wifi className={`h-[13px] w-[19px] ${online === false ? 'opacity-40' : ''}`} />
        </span>
        <button type="button" aria-label="Ask Harsh's AI" title="Ask me anything" onClick={open('ask')} className={item}>
          <Search className="size-[19px]" />
        </button>
        <button type="button" aria-label="About Harsh" title="About Harsh" onClick={open('finder', 'home')} className={`${item} text-[#1a8cff]`}>
          <Info className="size-[17px]" />
        </button>
        <time className="tabular-nums">{useClock()}</time>
      </div>
    </header>
  )
}

/* ---------- headline ---------- */

const WORD = 'portfolio'

function Hero() {
  const { state } = useWindows()
  const [over, setOver] = useState<number | null>(null)
  const dim = front(state) !== undefined
  const look = (i: number) => {
    const d = over === null ? 9 : Math.abs(i - over)
    if (d === 0) return { fontWeight: 900, transform: 'translateY(-10px) scale(1.3)' }
    if (d === 1) return { fontWeight: 500, transform: 'translateY(-5px) scale(1.1)' }
    return { fontWeight: 100 }
  }
  return (
    <h1
      aria-label="Hey, I'm Harsh! Welcome to my portfolio"
      className="absolute font-thin transition-[opacity,transform] duration-350 ease-[cubic-bezier(0.4,0,0.2,1)]"
      style={{
        left: 'round(calc(50vw + 75px), 1px)',
        top: 'round(calc(50vh - 11px), 1px)',
        translate: '-50% -50%',
        opacity: dim ? 0.25 : 1,
        transform: dim ? 'scale(0.95)' : 'none',
      }}
    >
      <span aria-hidden className="block whitespace-nowrap font-hello text-[32px] leading-[48px]">Hey, I'm Harsh! welcome to my</span>
      <span aria-hidden className="block whitespace-nowrap font-hero text-[min(112px,12vw)] leading-[1.5]" onPointerLeave={() => setOver(null)}>
        {[...WORD].map((c, i) => (
          <span key={i} className="letter" style={look(i)} onPointerEnter={() => setOver(i)}>{c}</span>
        ))}
      </span>
    </h1>
  )
}

/* ---------- folders ---------- */

const FOLDER = '/icons/folder.svg'
const COLUMNS: { label: string; img: string; place?: Place; pick?: string }[][] = [
  [
    ...['rag-engine', 'csi-events', 'patient-management'].map((id) => ({ label: project(id).name, img: FOLDER, place: 'projects' as const, pick: id })),
    { label: 'Fin Tradify', img: FOLDER, place: 'experience', pick: 'fin-tradify' },
  ],
  [
    { label: 'Resume.pdf', img: '/icons/pdf.svg' },
    { label: project('csi-events-app').name, img: FOLDER, place: 'projects', pick: 'csi-events-app' },
  ],
]

function Icons() {
  const { dispatch } = useWindows()
  return (
    <nav aria-label="Folders" className="absolute left-5 top-12 flex gap-[50px]">
      {COLUMNS.map((items, i) => (
        <div key={i} className="flex w-[100px] flex-col gap-9">
          {items.map(({ label, img, place, pick }) => (
            <Icon key={label} label={label} img={img} href={place ? '' : RESUME} onOpen={() => dispatch({ type: 'open', id: 'finder', place, pick })} />
          ))}
        </div>
      ))}
    </nav>
  )
}

function Icon({ label, href, img, onOpen }: { label: string; href: string; img: string; onOpen: () => void }) {
  const at = useRef({ x: 0, y: 0 })
  const moved = useRef(false)
  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || e.pointerType === 'touch') return
    const el = e.currentTarget
    const from = { ...at.current }
    moved.current = false
    follow(e, (dx, dy) => {
      if (!moved.current && Math.hypot(dx, dy) < 5) return
      moved.current = true
      document.documentElement.classList.add('dragging')
      at.current = { x: from.x + dx, y: from.y + dy }
      el.style.translate = `${at.current.x}px ${at.current.y}px`
    })
  }
  const onClick = (e: MouseEvent) => {
    if (moved.current) e.preventDefault()
    else if (!href) onOpen()
  }
  const inside = (
    <>
      <span className="grid size-[70px] place-items-center">
        <img src={img} alt="" draggable={false} className="w-[70px]" />
      </span>
      <span className="-mx-1.5 mt-1 max-w-[96px] rounded px-1 py-0.5 text-center text-[13px] font-medium leading-[15.6px] [overflow-wrap:anywhere] [text-shadow:0_1px_2px_rgb(0_0_0/0.8)]">{label}</span>
    </>
  )
  const props = {
    onPointerDown,
    onClick,
    draggable: false,
    className: 'flex w-[100px] flex-col items-center rounded-lg p-2 transition-colors duration-200 hover:bg-white/10',
  }
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" aria-label={`${label}, opens in a new tab`} {...props}>{inside}</a>
  ) : (
    <button type="button" {...props}>{inside}</button>
  )
}

/* ---------- dock ---------- */

const APPS: { id: AppId; label: string; img: string }[] = [
  { id: 'finder', label: 'Finder', img: '/icons/dock-files.svg' },
  { id: 'browser', label: 'Browser', img: '/icons/dock-browser.svg' },
  { id: 'gallery', label: 'Gallery', img: '/icons/dock-gallery.svg' },
  { id: 'contact', label: 'Contact', img: '/icons/dock-contacts.svg' },
  { id: 'terminal', label: 'Terminal', img: '/icons/dock-terminal.svg' },
  { id: 'ask', label: 'Ask Me', img: '/icons/spark-blue.svg' },
]

function Dock() {
  const { state, dispatch } = useWindows()
  const top = front(state)
  return (
    <nav aria-label="Dock" className="absolute bottom-[37px] left-1/2 z-[900] flex -translate-x-1/2 gap-[18px] rounded-[20px] border border-white/10 bg-white/20 p-[15px] shadow-[0_4px_30px_rgba(0,0,0,0.1)] backdrop-blur-[10px]">
      {APPS.map(({ id, label, img }) => (
        <div key={id} className="peer relative transition-[margin] duration-200 hover:z-10 hover:mx-[5px]">
          <button
            type="button"
            aria-label={label}
            title={id === 'ask' ? undefined : label}
            // like a real dock: clicking the app in front tucks it away
            onClick={() => dispatch(top === id ? { type: 'hide', id } : { type: 'open', id })}
            className={`flex h-[50px] items-center rounded-xl bg-white/80 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.05),0_2px_5px_rgba(0,0,0,0.2)] transition-transform duration-200 hover:-translate-y-[17.5px] hover:scale-130 ${id === 'ask' ? 'w-[120px] gap-2 pl-3' : 'w-[50px] justify-center'}`}
          >
            <img src={img} alt="" width={40} height={40} draggable={false} className={id === 'ask' ? 'size-10 p-1' : 'size-10'} />
            {id === 'ask' && <span className="whitespace-nowrap text-[13px] font-semibold leading-[19.5px] text-[#1a1a1a]">Ask Me</span>}
          </button>
          {state.wins[id] && <span aria-hidden className="absolute -bottom-[7px] left-1/2 size-1 -translate-x-1/2 rounded-full bg-white/70 shadow-[0_0_3px_rgba(0,0,0,0.5)]" />}
        </div>
      ))}
    </nav>
  )
}

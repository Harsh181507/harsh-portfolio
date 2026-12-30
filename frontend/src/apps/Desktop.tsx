import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import type { Place } from '../lib/files'
import { profile, project, RESUME } from '../lib/profile'
import { usePhone } from '../lib/screen'
import { front, useWindows, type AppId } from '../lib/windows'
import { Info, Mark, Right, Search, Wifi } from '../ui/icons'
import { Initials } from '../ui/Initials'
import { follow, still } from '../ui/Window'
import { AskWindow } from './Ask'
import { BrowserWindow } from './Browser'
import { ContactWindow } from './Contact'
import { FinderWindow } from './Finder'
import { GalleryWindow } from './Gallery'
import { TerminalWindow } from './Terminal'

export function Desktop({ online }: { online: boolean | null }) {
  const phone = usePhone()
  return (
    <div className="fixed inset-x-0 top-(--off) h-(--full) select-none overflow-hidden bg-[#0a1480] bg-cover bg-center" style={{ backgroundImage: 'url(/images/wallpaper.webp)' }}>
      <MenuBar online={online} />
      <main>
        {/* a phone stacks these between the menu bar and the dock */}
        <div className="phone:absolute phone:inset-x-0 phone:bottom-(--foot) phone:top-(--bar) phone:flex phone:flex-col phone:justify-evenly phone:px-4 side:flex-row side:items-center side:gap-6 side:px-8">
          <Hero />
          {phone === 'tall' && <Card />}
          <Icons key={phone ? 'phone' : 'computer'} />
        </div>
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
  return now.split(/, (?=\d+:)/)
}

function MenuBar({ online }: { online: boolean | null }) {
  const { dispatch } = useWindows()
  const phone = usePhone()
  const [day, time] = useClock()
  const open = (id: AppId, place?: Place) => () => dispatch({ type: 'open', id, place })
  const item = "relative transition-opacity hover:opacity-70 after:absolute after:-inset-x-2 after:-inset-y-3.5 after:content-['']"
  const status = online === null ? 'Checking the AI' : online ? 'The AI is online' : 'The AI is offline'
  return (
    <header className="menu absolute inset-x-0 top-0 z-[1000] flex h-[50px] items-center justify-between bg-[rgba(30,30,40,0.4)] px-4 text-[13px] leading-[19.5px] phone:h-(--bar) phone:pl-[max(16px,env(safe-area-inset-left))] phone:pr-[max(16px,env(safe-area-inset-right))] phone:backdrop-blur-md">
      <nav aria-label="Menu" className="flex items-center gap-4">
        <button type="button" aria-label="About Harsh" onClick={open('finder', 'home')} className={`${item} mr-1`}>
          <Mark className="h-[23px] w-[19px]" />
        </button>
        <button type="button" onClick={open('finder', 'home')} className={`${item} font-semibold`}>Harsh's Portfolio</button>
        {!phone && (
          <>
            <button type="button" onClick={open('finder', 'projects')} className={item}>Projects</button>
            <button type="button" onClick={open('contact')} className={item}>Contact</button>
            <a href={RESUME} target="_blank" rel="noreferrer" className={item}>Resume</a>
          </>
        )}
      </nav>
      <div className="flex items-center gap-4">
        <span role="img" aria-label={status} title={status}>
          <Wifi className={`h-[13px] w-[19px] ${online === false ? 'opacity-40' : ''}`} />
        </span>
        <button type="button" aria-label="Ask Harsh's AI" title="Ask me anything" onClick={open('ask')} className={item}>
          <Search className="size-[19px]" />
        </button>
        {!phone && (
          <button type="button" aria-label="About Harsh" title="About Harsh" onClick={open('finder', 'home')} className={`${item} text-[#1a8cff]`}>
            <Info className="size-[17px]" />
          </button>
        )}
        <time className="tabular-nums">{phone ? time : `${day}, ${time}`}</time>
      </div>
    </header>
  )
}

/* ---------- headline ---------- */

const WORD = 'portfolio'

function Hero() {
  const { state } = useWindows()
  const [over, setOver] = useState<number | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => still(title.current), [])
  const dim = front(state) !== undefined
  const look = (i: number): CSSProperties => {
    const d = over === null ? 9 : Math.abs(i - over)
    if (d === 0) return { fontWeight: 900, transform: 'translateY(-10px) scale(1.3)' }
    if (d === 1) return { fontWeight: 500, transform: 'translateY(-5px) scale(1.1)' }
    return { fontWeight: 100 }
  }
  return (
    <h1
      ref={title}
      aria-label="Hey, I'm Harsh! Welcome to my portfolio"
      // lets a finger slide from letter to letter
      onPointerDown={(e) => (e.target as Element).releasePointerCapture?.(e.pointerId)}
      className="hello font-thin transition-[opacity,transform] duration-350 ease-[cubic-bezier(0.4,0,0.2,1)] side:flex-1"
      style={{ opacity: dim ? 0.25 : 1, transform: dim ? 'scale(0.95)' : 'none' }}
    >
      <span aria-hidden className="block whitespace-nowrap font-hello text-[32px] leading-[48px] phone:text-[min(7.4vw,34px)] phone:leading-[1.3]">Hey, I'm Harsh! welcome to my</span>
      <span aria-hidden className="block whitespace-nowrap font-hero text-[min(112px,12vw)] leading-[1.5] phone:text-[min(19.5vw,12vh,110px)] phone:leading-[1.25] side:text-[8.6vw]" onPointerLeave={() => setOver(null)}>
        {[...WORD].map((c, i) => (
          <span key={i} className="letter" style={{ ...look(i), '--i': i } as CSSProperties} onPointerEnter={() => setOver(i)}>{c}</span>
        ))}
      </span>
    </h1>
  )
}

/* ---------- a widget, only on phones ---------- */

/** A phone has room for one window at a time, so who this is stays on the desktop. */
function Card() {
  const { dispatch } = useWindows()
  return (
    <button
      type="button"
      onClick={() => dispatch({ type: 'open', id: 'finder', place: 'home', pick: 'about' })}
      className="mx-auto flex w-full max-w-[420px] items-center gap-3 rounded-[22px] border border-white/15 bg-white/12 p-3.5 text-left font-win shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_10px_30px_rgb(0_0_0/0.25)] backdrop-blur-xl transition-transform active:scale-[0.97] [@media(max-height:540px)]:hidden"
    >
      <Initials className="size-[56px] text-[19px]" />
      <span className="min-w-0 flex-1">
        <b className="block truncate text-[17px] font-semibold leading-[22px] tracking-[-0.01em]">{profile.name}</b>
        <span className="block truncate text-[13px] leading-[19px] text-white/80">{profile.headline}</span>
        <span className="mt-1 flex items-center gap-1.5 text-[12.5px] font-medium leading-4 text-white/90">
          <span aria-hidden className="size-[7px] rounded-full bg-[#32d74b] shadow-[0_0_6px_#32d74b]" />Open to internships
        </span>
      </span>
      <Right aria-hidden className="-ml-1 size-4 shrink-0 text-white/50" />
    </button>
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
    <nav aria-label="Folders" className="absolute left-5 top-12 flex gap-[50px] phone:static phone:mx-auto phone:grid phone:w-full phone:max-w-[420px] phone:grid-cols-3 phone:gap-x-1 phone:gap-y-3 side:flex-1">
      {COLUMNS.map((items, i) => (
        <div key={i} className="flex w-[100px] flex-col gap-9 phone:contents">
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
      <span className="grid size-[70px] place-items-center phone:size-[62px] side:size-[46px]">
        <img src={img} alt="" draggable={false} className="w-[70px]" />
      </span>
      <span className="-mx-1.5 mt-1 max-w-[96px] phone:max-w-[108px] rounded px-1 py-0.5 text-center text-[13px] font-medium leading-[15.6px] [overflow-wrap:anywhere] [text-shadow:0_1px_2px_rgb(0_0_0/0.8)]">{label}</span>
    </>
  )
  const props = {
    onPointerDown,
    onClick,
    draggable: false,
    className: 'flex w-[100px] flex-col items-center rounded-lg p-2 transition-colors duration-200 hover:bg-white/10 phone:w-full phone:rounded-2xl phone:px-0 phone:py-1.5 phone:active:bg-white/15 side:py-0.5',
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
    <nav
      aria-label="Dock"
      data-top={top && (state.wins[top]!.max ? 'max' : 'open')}
      className="dock absolute bottom-[37px] left-1/2 z-[900] flex -translate-x-1/2 gap-[18px] rounded-[20px] border border-white/10 bg-white/20 p-[15px] shadow-[0_4px_30px_rgba(0,0,0,0.1)] backdrop-blur-[10px] phone:bottom-(--low) phone:w-max phone:gap-1.5 phone:rounded-[21px] phone:p-2 phone:backdrop-blur-xl"
    >
      {APPS.map(({ id, label, img }) => (
        <div key={id} className="peer relative transition-[margin] duration-200 hover:z-10 hover:mx-[5px]">
          <button
            type="button"
            aria-label={label}
            title={id === 'ask' ? undefined : label}
            // like a real dock: clicking the app in front tucks it away
            onClick={() => dispatch(top === id ? { type: 'hide', id } : { type: 'open', id })}
            className={`flex h-[50px] items-center rounded-xl bg-white/80 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.05),0_2px_5px_rgba(0,0,0,0.2)] transition-transform duration-200 hover:-translate-y-[17.5px] hover:scale-130 phone:h-(--app) phone:rounded-[12px] phone:active:scale-90 ${id === 'ask' ? 'w-[120px] gap-2 pl-3 phone:w-auto phone:gap-0.5 phone:px-2' : 'w-[50px] justify-center phone:w-(--app)'}`}
          >
            <img src={img} alt="" width={40} height={40} draggable={false} className={id === 'ask' ? 'size-10 p-1 phone:size-[27px] phone:p-0' : 'size-10 phone:size-[82%]'} />
            {id === 'ask' && <span className="whitespace-nowrap text-[13px] font-semibold leading-[19.5px] text-[#1a1a1a] max-[349px]:hidden">Ask Me</span>}
          </button>
          {state.wins[id] && <span aria-hidden className="absolute -bottom-[7px] left-1/2 phone:-bottom-1.5 size-1 -translate-x-1/2 rounded-full bg-white/70 shadow-[0_0_3px_rgba(0,0,0,0.5)]" />}
        </div>
      ))}
    </nav>
  )
}

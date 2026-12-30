import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { find, inside, LINKS, TAGS, TITLES, type FolderId, type Icon, type Item, type Place, type Tag } from '../lib/files'
import { useWindows } from '../lib/windows'
import { FileIcon } from '../ui/FileIcon'
import { Briefcase, Cap, Chip, Cross, Folder, Grid, Home, Left, Person, Right, Rows, Search, Spark } from '../ui/icons'
import { Group, Row, Sidebar, Tool } from '../ui/Mac'
import { Window } from '../ui/Window'
import { Dot, Preview } from './Preview'

type Spot = { place: Place; pick: string }

const FAVORITES: [FolderId, string, Icon][] = [
  ['home', 'About Me', Person],
  ['experience', 'Experience', Briefcase],
  ['projects', 'Projects', Folder],
  ['skills', 'Skills', Chip],
  ['education', 'Education', Cap],
]

/** The file to show first in a place, so the preview is never empty. */
const first = (place: Place) => inside(place).find((i) => !i.opens)?.id ?? ''

export function FinderWindow() {
  return (
    <Window id="finder" label="Finder" w={800} h="min(600px, 100vh - 193px)" className="!flex-row bg-[#2c2c36]/75 backdrop-blur-[40px] backdrop-saturate-150">
      <Finder />
    </Window>
  )
}

function Finder() {
  const { state, dispatch } = useWindows()
  const [trail, setTrail] = useState<{ list: Spot[]; at: number }>(() => {
    const place = state.go?.place ?? 'home'
    return { list: [{ place, pick: state.go?.pick ?? first(place) }], at: 0 }
  })
  const [view, setView] = useState<'icons' | 'list'>('icons')
  const [query, setQuery] = useState('')
  const spot = trail.list[trail.at]
  const moved = useRef(0)

  const pick = (id: string) => setTrail(({ list, at }) => ({ list: list.with(at, { ...list[at], pick: id }), at }))
  const go = (place: Place, id = first(place)) => {
    moved.current = performance.now()
    setQuery('')
    setTrail(({ list, at }) =>
      list[at].place === place
        ? { list: list.with(at, { place, pick: id }), at }
        : { list: [...list.slice(0, at + 1), { place, pick: id }], at: at + 1 },
    )
  }
  const step = (n: number) => {
    setQuery('')
    setTrail(({ list, at }) => ({ list, at: at + n }))
  }

  // the menu bar and the desktop folders can send this window somewhere while it is open
  const seen = useRef(state.go?.n)
  useEffect(() => {
    if (!state.go || state.go.n === seen.current) return
    seen.current = state.go.n
    go(state.go.place, state.go.pick)
  })

  const searching = query.trim().length > 0
  const shown = searching ? find(query) : inside(spot.place)
  const chosen = shown.find((i) => i.id === spot.pick) ?? shown.find((i) => !i.opens) ?? shown[0]
  const open = (i: Item) => (i.opens ? go(i.opens) : pick(i.id))
  /** Double click does the first thing the file offers. The second click right after changing folders doesn't count. */
  const launch = (i: Item) => {
    const a = i.actions[0]
    if (!a || performance.now() - moved.current < 500) return
    if (a.picture) dispatch({ type: 'picture', id: a.picture })
    else if (a.href) window.open(a.href, '_blank', 'noopener')
  }

  return (
    <>
      <Sidebar id="finder" label="Places">
        <Group title="Favorites">
          {FAVORITES.map(([id, label, Glyph]) => (
            <Row key={id} on={!searching && spot.place === id} onClick={() => go(id)}><Glyph className="size-[15px] text-[#3b9dff]" />{label}</Row>
          ))}
        </Group>
        <Group title="Links">
          {LINKS.map(({ label, icon: Glyph, href }) => (
            <Row key={label} href={href}><Glyph className="size-[15px] p-px text-[#3b9dff]" />{label}</Row>
          ))}
        </Group>
        <Group title="Tags">
          {(Object.keys(TAGS) as Tag[]).map((t) => (
            <Row key={t} on={!searching && spot.place === t} onClick={() => go(t)}><span className="grid size-[15px] place-items-center"><Dot color={TAGS[t]} /></span>{t}</Row>
          ))}
        </Group>
      </Sidebar>

      <div className="flex min-w-0 flex-1 flex-col bg-[#1e1e20]">
        <header data-bar className="flex h-[52px] shrink-0 cursor-grab items-center gap-0.5 border-b border-black/50 bg-[#2b2b2e] pl-2 pr-3">
          <Tool label="Back" disabled={trail.at === 0} onClick={() => step(-1)}><Left className="size-[17px]" /></Tool>
          <Tool label="Forward" disabled={trail.at === trail.list.length - 1} onClick={() => step(1)}><Right className="size-[17px]" /></Tool>
          <h2 className="ml-1.5 min-w-0 flex-1 truncate text-[15px] font-bold tracking-[-0.01em] text-white/90">{searching ? 'Search' : TITLES[spot.place]}</h2>
          <div role="group" aria-label="View" className="mr-2 flex rounded-[7px] bg-black/25 p-0.5">
            <Tool label="Icons" small on={view === 'icons'} onClick={() => setView('icons')}><Grid className="size-[15px]" /></Tool>
            <Tool label="List" small on={view === 'list'} onClick={() => setView('list')}><Rows className="size-[15px]" /></Tool>
          </div>
          <button
            type="button"
            onClick={() => dispatch({ type: 'open', id: 'ask' })}
            className="mr-2 flex h-7 items-center gap-1.5 rounded-[7px] bg-black/25 px-2.5 text-[12px] font-medium text-white/90 transition-colors hover:bg-white/12"
          >
            <Spark className="size-[15px] text-[#FEBC2E]" />Ask Me
          </button>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-[7px] size-3.5 text-white/55" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Escape' || !query) return
                e.stopPropagation() // the first Escape empties the field, the next one closes the window
                setQuery('')
              }}
              aria-label="Search my files"
              placeholder="Search"
              spellCheck={false}
              className="h-7 w-[132px] rounded-[7px] border border-white/10 bg-black/25 pl-7 pr-6 text-[12px] text-white outline-none placeholder:text-white/50 focus:border-[#0a84ff] focus:ring-2 focus:ring-[#0a84ff]/40"
            />
            {query && (
              <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="absolute right-1.5 top-1.5 grid size-4 place-items-center rounded-full bg-white/25 text-black/80 hover:bg-white/40">
                <Cross className="size-2.5" strokeWidth={3.4} />
              </button>
            )}
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <div className="scroll min-w-0 flex-1" onKeyDown={(e) => arrows(e, pick)}>
            {shown.length === 0 ? (
              <p className="px-6 pt-16 text-center text-[13px] leading-5 text-white/60">Nothing on my resume mentions “{query.trim()}”.</p>
            ) : view === 'icons' ? (
              <ul aria-label="Files" className="grid grid-cols-[repeat(auto-fill,minmax(108px,1fr))] gap-y-3 px-2.5 py-4">
                {shown.map((i) => <Tile key={i.id} i={i} on={i === chosen} onClick={() => open(i)} onDoubleClick={() => launch(i)} />)}
              </ul>
            ) : (
              <div className="px-2 pb-3">
                <div className="sticky top-0 z-10 grid grid-cols-[1fr_112px] border-b border-white/10 bg-[#1e1e20] px-2 py-1.5 text-[11px] font-medium text-white/60"><span>Name</span><span>Kind</span></div>
                <ul aria-label="Files" className="pt-1">
                  {shown.map((i) => <Line key={i.id} i={i} on={i === chosen} onClick={() => open(i)} onDoubleClick={() => launch(i)} />)}
                </ul>
              </div>
            )}
          </div>
          {chosen && (
            <aside aria-label={`Preview of ${chosen.name}`} className="flex w-[clamp(256px,34%,400px)] shrink-0 flex-col border-l border-black/40 bg-[#242427]">
              <Preview item={chosen} onFolder={go} />
            </aside>
          )}
        </div>

        <footer className="flex h-[26px] shrink-0 items-center gap-1 border-t border-black/40 bg-[#2b2b2e] px-3 text-[11px] text-white/60">
          <button type="button" onClick={() => go('home')} className="flex items-center gap-1 rounded hover:text-white"><Home className="size-3" />{TITLES.home}</button>
          {spot.place !== 'home' && !searching && <Crumb><button type="button" onClick={() => go(spot.place)} className="rounded hover:text-white">{TITLES[spot.place]}</button></Crumb>}
          {chosen && <Crumb><span className="truncate">{chosen.name}</span></Crumb>}
          <span className="ml-auto shrink-0 pl-3">{shown.length === 1 ? '1 item' : `${shown.length} items`}</span>
        </footer>
      </div>
    </>
  )
}

/** Arrow keys move between files, like in Finder. */
function arrows(e: KeyboardEvent<HTMLElement>, pick: (id: string) => void) {
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-file]')]
  const at = all.indexOf(document.activeElement as HTMLElement)
  if (at < 0) return
  const top = all[0].getBoundingClientRect().top
  const across = all.filter((f) => Math.abs(f.getBoundingClientRect().top - top) < 2).length
  const next = all[at + ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: across, ArrowUp: -across }[e.key] ?? NaN)]
  if (!next) return
  e.preventDefault()
  next.focus()
  pick(next.dataset.file!)
}

type FileProps = { i: Item; on: boolean; onClick: () => void; onDoubleClick: () => void }

function Tile({ i, on, ...act }: FileProps) {
  return (
    <li>
      <button type="button" data-file={i.id} aria-pressed={i.opens ? undefined : on} {...act} className="group flex w-full flex-col items-center gap-1 rounded-lg px-1 outline-offset-0">
        <span className={`grid size-[78px] place-items-center rounded-lg ${on ? 'bg-white/14' : 'group-hover:bg-white/6'}`}><FileIcon item={i} size={62} /></span>
        <span className={`max-w-full rounded-[4px] px-1.5 text-center text-[12px] leading-[17px] ${on ? 'bg-[#0a5fd6] text-white' : 'text-white/90'}`}>
          {i.tags.map((t) => <span key={t} className="mr-1.5"><Dot color={TAGS[t]} ring={on} /></span>)}{i.name}
        </span>
      </button>
    </li>
  )
}

function Line({ i, on, ...act }: FileProps) {
  return (
    <li className="group">
      <button
        type="button"
        data-file={i.id}
        aria-pressed={i.opens ? undefined : on}
        {...act}
        className={`grid w-full grid-cols-[1fr_112px] items-center rounded-[5px] px-2 py-[5px] text-left text-[12px] leading-4 -outline-offset-2 ${on ? 'bg-[#0a5fd6]' : 'group-odd:bg-white/[0.045]'}`}
      >
        <span className="flex min-w-0 items-center gap-2"><span className="grid w-[18px] shrink-0 place-items-center"><FileIcon item={i} size={16} /></span><span className="truncate">{i.name}</span>{i.tags.map((t) => <Dot key={t} color={TAGS[t]} ring={on} />)}</span>
        <span className={`truncate ${on ? 'text-white/90' : 'text-white/60'}`}>{i.kind}</span>
      </button>
    </li>
  )
}

const Crumb = ({ children }: { children: ReactNode }) => (
  <>
    <Right aria-hidden className="size-2.5 shrink-0 text-white/35" />
    <span className="flex min-w-0 items-center">{children}</span>
  </>
)

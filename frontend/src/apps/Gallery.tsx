import { useEffect, useRef, useState } from 'react'
import type { Icon, Place } from '../lib/files'
import { useLikes } from '../lib/likes'
import { useWindows } from '../lib/windows'
import { Diagram } from '../ui/Diagram'
import { diagram, diagrams, type Diagram as Spec } from '../ui/diagrams'
import { Chart, Cross, Dash, Heart, Left, Phone, Photo, Plan, Plus, Right, Search, Server, SparkLine } from '../ui/icons'
import { Group, Row, Sidebar, Tool } from '../ui/Mac'
import { Window } from '../ui/Window'

type Album = 'Library' | 'Favorites' | 'System Design' | 'In Numbers' | Spec['area']
const LIBRARY: [Album, Icon][] = [['Library', Photo], ['Favorites', (p) => <Heart {...p} />]]
const ALBUMS: [Album, Icon][] = [['System Design', Plan], ['In Numbers', Chart], ['Backend', Server], ['Android', Phone], ['AI', SparkLine]]

/** Results from the resume. A click shows the file they come from in Finder. */
type Number_ = { id: string; big: string; small: string; bg: [string, string]; area: Spec['area']; place: Place; pick: string }
export const NUMBERS: Number_[] = [
  { id: 'n-latency', big: '600 ms', small: 'to answer a search in RAG Engine, down from 1200', bg: ['#6a35e0', '#2a1a8f'], area: 'AI', place: 'projects', pick: 'rag-engine' },
  { id: 'n-endpoints', big: '30+', small: 'REST API endpoints behind CSI Events', bg: ['#0f8a7e', '#0a3f63'], area: 'Backend', place: 'projects', pick: 'csi-events' },
  { id: 'n-apps', big: '2 apps', small: 'live on the Google Play Store, built at Fin Tradify', bg: ['#c2570c', '#7c1d3f'], area: 'Android', place: 'experience', pick: 'fin-tradify' },
  { id: 'n-award', big: '1st place', small: 'at the Polyversity Hackathon', bg: ['#2563eb', '#1e1b6b'], area: 'Backend', place: 'education', pick: 'polyversity' },
]
/** Every step keeps the wall a full rectangle: 12 squares, 4 of them for the first picture. */
const ZOOM = [6, 4, 3, 2]

const has = (query: string, ...texts: (string | undefined)[]) => query.toLowerCase().split(/\s+/).every((w) => texts.join(' ').toLowerCase().includes(w))
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

export function GalleryWindow() {
  return (
    <Window id="gallery" label="Gallery" w={800} h="min(580px, 100vh - 193px)" className="!flex-row bg-[#2c2c36]/75 backdrop-blur-[40px] backdrop-saturate-150">
      <Gallery />
    </Window>
  )
}

function Gallery() {
  const { dispatch } = useWindows()
  const [album, setAlbum] = useState<Album>('Library')
  const [zoom, setZoom] = useState(2)
  const [query, setQuery] = useState('')
  const [likes, like] = useLikes()
  const q = query.trim()
  const fits = (area: string, id: string, kind: Album) => q !== '' || album === 'Library' || album === kind || album === area || (album === 'Favorites' && likes.includes(id))
  const plans = diagrams.filter((d) => fits(d.area, d.id, 'System Design') && has(q, d.title, d.sub, d.area, ...d.nodes.flatMap((n) => [n.t, n.s])))
  const numbers = NUMBERS.filter((n) => fits(n.area, n.id, 'In Numbers') && has(q, n.big, n.small, n.area))
  const count = [plans.length && plural(plans.length, 'design'), numbers.length && plural(numbers.length, 'number')].filter(Boolean).join(', ')
  const wall = plans.length > 3
  const choose = (a: Album) => () => {
    setQuery('')
    setAlbum(a)
  }
  const rows = (list: [Album, Icon][]) =>
    list.map(([name, Glyph]) => <Row key={name} on={!q && album === name} onClick={choose(name)}><Glyph className="size-[15px] text-[#3b9dff]" />{name}</Row>)
  return (
    <>
      <Sidebar id="gallery" label="Albums">
        <Group title="Photos">{rows(LIBRARY)}</Group>
        <Group title="Albums">{rows(ALBUMS)}</Group>
      </Sidebar>

      <div className="flex min-w-0 flex-1 flex-col bg-[#1b1b1d]">
        <header data-bar className="flex h-[52px] shrink-0 cursor-grab items-center border-b border-black/50 bg-[#2b2b2e] pl-4 pr-3">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[15px] font-bold leading-[18px] tracking-[-0.01em] text-white/90">{q ? 'Search' : album}</h2>
            <p className="truncate text-[11px] leading-[14px] text-white/60">{count || 'No pictures'}</p>
          </div>
          <div className="mr-3 flex items-center gap-0.5">
            <Tool label="Smaller pictures" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}><Dash className="size-3.5" strokeWidth={2.2} /></Tool>
            <input type="range" min={0} max={ZOOM.length - 1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="Picture size" aria-valuetext={`${ZOOM[zoom]} in a row`} className="slider w-[76px]" />
            <Tool label="Bigger pictures" disabled={zoom === ZOOM.length - 1} onClick={() => setZoom(zoom + 1)}><Plus className="size-3.5" strokeWidth={2.2} /></Tool>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-[7px] size-3.5 text-white/55" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Escape' || !query) return
                e.stopPropagation()
                setQuery('')
              }}
              aria-label="Search pictures"
              placeholder="Search"
              spellCheck={false}
              className="h-7 w-[132px] rounded-[7px] border border-white/10 bg-black/25 pl-7 pr-6 text-[12px] text-white outline-none placeholder:text-white/50 focus:border-[#0a84ff] focus:ring-2 focus:ring-[#0a84ff]/40"
            />
            {query && (
              <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="absolute right-1.5 top-1.5 grid size-4 place-items-center rounded-full bg-white/25 text-black/80 hover:bg-white/40"><Cross className="size-2.5" strokeWidth={3.4} /></button>
            )}
          </div>
        </header>

        <div className="scroll flex-1 p-1 [overflow-anchor:none]">
          {plans.length + numbers.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-8 text-center">
              {q ? <Search className="size-10 text-white/30" /> : <Heart className="size-10 text-white/30" />}
              <p className="mt-3 text-[17px] font-semibold leading-6 text-white/90">{q ? `Nothing for “${q}”` : 'No favorites yet'}</p>
              <p className="mt-1 text-[13px] leading-5 text-white/60">{q ? 'Try a tool, like Kafka or Room.' : 'Press the heart on a picture to keep it here.'}</p>
            </div>
          ) : (
            <ul aria-label="Pictures" className="grid gap-1" style={{ gridTemplateColumns: `repeat(${ZOOM[zoom]}, minmax(0, 1fr))` }}>
              {plans.map((d, i) => (
                <Tile
                  key={d.id}
                  hero={wall && i === 0}
                  name={d.title}
                  bg={d.bg}
                  liked={likes.includes(d.id)}
                  onOpen={() => dispatch({ type: 'picture', id: d.id })}
                  onLike={() => like(d.id)}
                  small={ZOOM[zoom] > 4}
                >
                  <Diagram spec={d} view={wall && i === 0 ? 'whole' : 'close'} cover={!(wall && i === 0)} className={wall && i === 0 ? 'absolute inset-x-0 top-0 h-[84%] w-full p-[2%]' : 'absolute inset-0 size-full'} />
                  <Caption title={d.title} color={d.bg[1]} line={wall && i === 0 && ZOOM[zoom] < 6 ? d.sub : undefined} />
                </Tile>
              ))}
              {numbers.map((n) => (
                <Tile key={n.id} name={`${n.big} ${n.small}`} bg={n.bg} liked={likes.includes(n.id)} onOpen={() => dispatch({ type: 'open', id: 'finder', place: n.place, pick: n.pick })} onLike={() => like(n.id)} small={ZOOM[zoom] > 4}>
                  <span className="absolute inset-0 flex flex-col justify-end p-[7%] text-left">
                    <b className={`font-bold leading-[1.1] tracking-[-0.03em] ${['text-[18px]', 'text-[25px]', 'text-[33px]', 'text-[46px]'][zoom]}`}>{n.big}</b>
                    {zoom > 0 && <span className={`mt-1 text-white/85 ${zoom === 1 ? 'line-clamp-2 text-[10.5px] leading-[13px]' : 'text-[12px] leading-4'}`}>{n.small}</span>}
                  </span>
                </Tile>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}

/** The picture fades into the tile's own colour, so the words never run over its boxes. */
const Caption = ({ title, line, color }: { title: string; line?: string; color: string }) => (
  <span className="absolute -inset-x-px -bottom-px px-2.5 pb-2 pt-[15%] text-left" style={{ background: `linear-gradient(to top, ${color} 52%, transparent)` }}>
    <b className={`block truncate font-semibold ${line ? 'text-[16px] leading-5' : 'text-[12px] leading-4'}`}>{title}</b>
    {line && <span className="block truncate text-[12px] leading-4 text-white/85">{line}</span>}
  </span>
)

type TileProps = { name: string; hero?: boolean; small: boolean; bg: [string, string]; liked: boolean; onOpen: () => void; onLike: () => void; children: React.ReactNode }
function Tile({ name, hero, small, bg, liked, onOpen, onLike, children }: TileProps) {
  return (
    <li className={`group relative ${hero ? 'col-span-2 row-span-2' : 'aspect-[4/3]'}`}>
      <button type="button" onClick={onOpen} aria-label={`Show ${name}`} className="absolute inset-0 overflow-hidden rounded-[5px] outline-offset-[-3px] transition-[filter] hover:brightness-110" style={{ background: `linear-gradient(135deg, ${bg[0]}, ${bg[1]})` }}>
        {children}
      </button>
      <button
        type="button"
        aria-label={liked ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
        aria-pressed={liked}
        onClick={onLike}
        className={`absolute right-1.5 top-1.5 grid place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-opacity after:absolute after:-inset-1.5 after:content-[''] focus-visible:opacity-100 pointer-coarse:opacity-100 ${small ? 'size-5' : 'size-6'} ${liked ? '' : 'opacity-0 group-hover:opacity-100'}`}
      >
        <Heart on={liked} className={small ? 'size-2.5' : 'size-3'} />
      </button>
    </li>
  )
}

/* ---------- one picture, large ---------- */

/** Covers the whole page. Finder and phones use it too. */
export function Viewer() {
  const { state, dispatch } = useWindows()
  const [likes, like] = useLikes()
  const spec = state.picture ? diagram(state.picture) : undefined
  const box = useRef<HTMLDivElement>(null)
  const open = Boolean(spec)
  useEffect(() => {
    if (!open) return
    const back = document.activeElement as HTMLElement | null
    box.current?.focus({ preventScroll: true })
    return () => back?.focus?.({ preventScroll: true })
  }, [open])
  if (!spec) return null
  const at = diagrams.indexOf(spec)
  const show = (id: string | null) => dispatch({ type: 'picture', id })
  const step = (n: number) => show(diagrams[(at + n + diagrams.length) % diagrams.length].id)
  const liked = likes.includes(spec.id)
  const side = 'absolute top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white/90 backdrop-blur-sm transition-colors hover:bg-white/25 max-md:hidden'
  return (
    <div
      ref={box}
      role="dialog"
      aria-modal
      aria-label={`${spec.title} system design`}
      tabIndex={-1}
      onKeyDown={(e) => (e.key === 'ArrowRight' ? step(1) : e.key === 'ArrowLeft' && step(-1))}
      className="fade-in fixed inset-0 z-[2000] flex flex-col bg-[#0c0c0f]/92 font-win outline-none backdrop-blur-2xl"
    >
      <header className="flex h-[52px] shrink-0 items-center border-b border-white/8 bg-white/6 px-3">
        <Tool label="Close" onClick={() => show(null)}><Left className="size-5" /></Tool>
        <div className="min-w-0 flex-1 px-2 text-center">
          <h2 className="truncate text-[14px] font-semibold leading-[18px]">{spec.title}</h2>
          <p className="truncate text-[11.5px] leading-[15px] text-white/65">{spec.sub}</p>
        </div>
        <Tool label={liked ? 'Remove from favorites' : 'Add to favorites'} on={liked} onClick={() => like(spec.id)}><Heart on={liked} className="size-4" /></Tool>
      </header>

      <div className="relative min-h-0 flex-1" onClick={(e) => e.target === e.currentTarget && show(null)}>
        <button type="button" aria-label="Previous" onClick={() => step(-1)} className={`${side} left-4`}><Left className="size-5" /></button>
        <button type="button" aria-label="Next" onClick={() => step(1)} className={`${side} right-4`}><Right className="size-5" /></button>
        {/* a wide picture scrolls sideways on a phone, so its words stay readable */}
        <div key={spec.id} className="scroll fade-in flex size-full items-center overflow-x-auto p-4 md:justify-center md:px-20 md:py-6">
          <div className="m-auto shrink-0 rounded-2xl p-5 shadow-2xl max-md:w-[720px] md:p-[2.5vmin]" style={{ background: `linear-gradient(135deg, ${spec.bg[0]}, ${spec.bg[1]})` }}>
            <Diagram spec={spec} view="whole" className="block h-auto w-full md:h-[calc(100vh-52px-76px-48px-5vmin)] md:max-h-[640px] md:w-auto md:max-w-[calc(100vw-160px-5vmin)]" />
          </div>
        </div>
      </div>

      <ul aria-label="All designs" className="flex h-[76px] shrink-0 items-center justify-center gap-1.5 border-t border-white/8 bg-white/4 px-3">
        {diagrams.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              aria-label={`Show ${d.title}`}
              aria-current={d === spec || undefined}
              onClick={() => show(d.id)}
              className={`block overflow-hidden rounded-[5px] transition-all ${d === spec ? 'h-[52px] w-[70px] ring-2 ring-[#0a84ff] ring-offset-2 ring-offset-[#0c0c0f]' : 'h-10 w-[54px] opacity-60 hover:opacity-100'}`}
              style={{ background: `linear-gradient(135deg, ${d.bg[0]}, ${d.bg[1]})` }}
            >
              <Diagram spec={d} view="close" cover className="size-full" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

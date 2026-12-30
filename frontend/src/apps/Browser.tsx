import { useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { mailto, profile, repo, RESUME } from '../lib/profile'
import { usePhone } from '../lib/screen'
import { Diagram } from '../ui/Diagram'
import { diagram } from '../ui/diagrams'
import { Cross, GitHub, LeetCode, Left, LinkedIn, Lock, Mail, Out, Paper, Plus, Reload, Right, Search } from '../ui/icons'
import { Tool } from '../ui/Mac'
import { Lights, Window } from '../ui/Window'

const { contact, projects } = profile
const GOOGLE = 'https://www.google.com/webhp?igu=1'
const search = (q: string) => `https://www.google.com/search?igu=1&q=${encodeURIComponent(q)}`

/** Turns what was typed into a web address, or a search when it isn't one. Only http and https are allowed. */
export function address(typed: string): string | null {
  const t = typed.trim()
  if (!t) return null
  if (/^(https?:\/\/)?(www\.)?google\.com\/?$/i.test(t)) return GOOGLE
  if (/^https?:\/\/\S+$/i.test(t)) return t
  if (/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(t)) return `https://${t}`
  return search(t)
}

const parse = (url: string) => {
  try {
    return new URL(url)
  } catch {
    return null
  }
}
const host = (url: string) => parse(url)?.hostname.replace(/^www\./, '') ?? url
const titleOf = (url: string | null) => (url === null ? 'Start Page' : (parse(url)?.searchParams.get('q') ?? host(url)))
/** Big sites that never let another website show them. The page can't tell by itself, so they are named here. */
const shy = (url: string) => /(^|\.)(github|gitlab|linkedin|leetcode|youtube|facebook|instagram|twitter|x|reddit|medium|stackoverflow|amazon|netflix|whatsapp|chatgpt|openai|claude|notion|figma)\.(com|ai|so|in)$/.test(host(url))

/** `null` in a trail is the start page. `n` goes up to load a page again. */
type Tab = { id: number; trail: (string | null)[]; at: number; n: number }
const blank = (id: number): Tab => ({ id, trail: [null], at: 0, n: 0 })

export function BrowserWindow() {
  return (
    <Window id="browser" label="Browser" w={800} h={560} className="bg-[#1b1c23]">
      <Browser />
    </Window>
  )
}

function Browser() {
  const tall = usePhone() === 'tall'
  const [{ tabs, on }, set] = useState({ tabs: [blank(1)], on: 1 })
  const tab = tabs.find((t) => t.id === on)!
  const url = tab.trail[tab.at]
  const change = (t: Partial<Tab>) => set((s) => ({ ...s, tabs: s.tabs.map((x) => (x.id === s.on ? { ...x, ...t } : x)) }))
  const go = (next: string | null) => change({ trail: [...tab.trail.slice(0, tab.at + 1), next], at: tab.at + 1 })
  const add = () => {
    const id = Math.max(...tabs.map((t) => t.id)) + 1
    set({ tabs: [...tabs, blank(id)], on: id })
  }
  const shut = (id: number) => {
    const left = tabs.filter((t) => t.id !== id)
    set({ tabs: left, on: on === id ? left[Math.max(0, tabs.findIndex((t) => t.id === id) - 1)].id : on })
  }
  const steps = (
    <>
      <Tool label="Back" disabled={tab.at === 0} onClick={() => change({ at: tab.at - 1 })}><Left className="size-[17px] tall:size-[21px]" /></Tool>
      <Tool label="Forward" disabled={tab.at === tab.trail.length - 1} onClick={() => change({ at: tab.at + 1 })}><Right className="size-[17px] tall:size-[21px]" /></Tool>
    </>
  )
  const more = (
    <>
      <Tool label="Open this page in a new browser tab" disabled={!url} onClick={() => url && window.open(url, '_blank', 'noopener')}><Out className="size-4 tall:size-[21px]" /></Tool>
      <Tool label="New tab" onClick={add}><Plus className="size-[18px] tall:size-[23px]" /></Tool>
    </>
  )
  return (
    <>
      <header data-bar className="flex h-[52px] shrink-0 cursor-grab items-center gap-0.5 border-b border-black/50 bg-[#2b2b2e] px-5 tall:pl-3.5 tall:pr-2.5">
        <Lights id="browser" />
        {!tall && <><span className="w-5" />{steps}</>}
        <Address key={`${on} ${tab.at} ${url}`} url={url} onGo={go} onReload={() => change({ n: tab.n + 1 })} />
        {!tall && more}
      </header>

      {tabs.length > 1 && (
        <div role="tablist" aria-label="Tabs" className="flex h-[30px] shrink-0 gap-px border-b border-black/50 bg-[#1f1f22] tall:h-10">
          {tabs.map((t) => (
            <div key={t.id} className={`group relative flex min-w-0 flex-1 items-center justify-center text-[11.5px] tall:text-[13px] ${t.id === on ? 'bg-[#2b2b2e] text-white/95' : 'text-white/60 hover:bg-white/5'}`}>
              <button type="button" role="tab" aria-selected={t.id === on} onClick={() => set({ tabs, on: t.id })} className="size-full truncate px-7 -outline-offset-2">{titleOf(t.trail[t.at])}</button>
              <button type="button" aria-label={`Close the tab ${titleOf(t.trail[t.at])}`} onClick={() => shut(t.id)} className="absolute left-1.5 grid size-[18px] place-items-center rounded opacity-0 hover:bg-white/15 after:absolute after:-inset-2 after:content-[''] focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"><Cross className="size-2.5" strokeWidth={2.6} /></button>
            </div>
          ))}
        </div>
      )}

      {tabs.map((t) => {
        const page = t.trail[t.at]
        return (
          <div key={t.id} hidden={t.id !== on} className="flex min-h-0 flex-1 flex-col">
            {page === null ? <StartPage onGo={go} /> : shy(page) ? <Refused url={page} /> : <Page key={`${page} ${t.n}`} url={page} />}
          </div>
        )
      })}

      {/* like Safari on a phone, the buttons are at the bottom, near the thumb */}
      {tall && <div role="toolbar" aria-label="Page" className="flex h-[50px] shrink-0 items-center justify-around border-t border-black/50 bg-[#2b2b2e] px-2 short:hidden">{steps}{more}</div>}
    </>
  )
}

/** Shows the site's name, and the whole address once it is clicked. */
function Address({ url, onGo, onReload }: { url: string | null; onGo: (url: string) => void; onReload: () => void }) {
  const [typed, setTyped] = useState<string | null>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next = address(typed ?? '')
    if (next) onGo(next)
  }
  const rest = typed === null
  const input = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    if (!rest) input.current?.select()
  }, [rest])
  const Sign = url ? Lock : Search
  return (
    <form onSubmit={submit} className="relative mx-3 min-w-0 flex-1 tall:ml-3.5 tall:mr-0">
      <Sign className={`pointer-events-none absolute left-2.5 top-2 size-3 text-white/55 tall:top-3 ${url ? '' : 'top-[7.5px] !size-3.5 tall:top-[11px]'}`} strokeWidth={2} />
      <input
        ref={input}
        value={typed ?? (url ? titleOf(url) : '')}
        onChange={(e) => setTyped(e.target.value)}
        onMouseDown={(e) => {
          if (!rest) return
          e.preventDefault() // the click would undo the selection
          e.currentTarget.focus()
        }}
        onFocus={() => setTyped(url ?? '')}
        onBlur={() => setTyped(null)}
        aria-label="Address"
        placeholder={usePhone() === 'tall' ? 'Search or enter website' : 'Search or enter website name'}
        enterKeyHint="go"
        autoCapitalize="off"
        spellCheck={false}
        autoComplete="off"
        className={`h-7 w-full rounded-[8px] bg-black/25 px-8 text-[12.5px] text-white outline-none placeholder:text-white/55 focus:ring-[3px] focus:ring-[#0a84ff]/60 tall:h-9 tall:rounded-[10px] tall:pr-9 tall:text-[16px] tall:placeholder:text-[14px] ${rest ? 'text-center' : ''}`}
      />
      {url && rest && (
        <button type="button" aria-label="Reload" title="Reload" onClick={onReload} className="absolute right-1.5 top-1 grid size-5 place-items-center rounded text-white/60 hover:bg-white/10 hover:text-white tall:right-1 tall:top-0.5 tall:size-8"><Reload className="size-3.5 tall:size-4" /></button>
      )}
    </form>
  )
}

/* ---------- the start page ---------- */

function StartPage({ onGo }: { onGo: (url: string) => void }) {
  return (
    <div className="scroll flex-1 bg-[#17181f] bg-[radial-gradient(60%_75%_at_8%_0%,#43309e,transparent),radial-gradient(55%_80%_at_100%_10%,#12509f,transparent)]">
      <div className="mx-auto max-w-[640px] px-7 pb-8 pt-7 tall:px-4 tall:pt-5">
        <h2 className="text-[20px] font-bold leading-6 tracking-[-0.01em]">Favorites</h2>
        <ul className="mt-4 grid grid-cols-6 tall:grid-cols-3 tall:gap-y-4">
          <Favorite label="Google" onClick={() => onGo(GOOGLE)} look="bg-white text-[27px] font-bold text-[#1a66ff]">G</Favorite>
          <Favorite label="GitHub" href={contact.github} look="bg-[#24282f]"><GitHub className="size-8" /></Favorite>
          <Favorite label="LinkedIn" href={contact.linkedin} look="bg-[#0a66c2]"><LinkedIn className="size-8" /></Favorite>
          <Favorite label="LeetCode" href={contact.leetcode} look="bg-[#cf6a08]"><LeetCode className="size-8" /></Favorite>
          <Favorite label="Resume" href={RESUME} look="bg-[#c8323c]"><Paper className="size-8" /></Favorite>
          <Favorite label="Email" href={mailto} look="bg-[#0a7cf0]"><Mail className="size-8" /></Favorite>
        </ul>

        <h2 className="mt-8 text-[20px] font-bold leading-6 tracking-[-0.01em]">My projects on GitHub</h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 tall:grid-cols-1">
          {projects.map((p) => {
            const spec = diagram(p.id)
            return (
              <li key={p.id}>
                <a href={repo(p)} target="_blank" rel="noreferrer" className="group flex h-full gap-3 rounded-xl bg-white/9 p-2.5 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.05)] transition-colors hover:bg-white/16">
                  {spec && (
                    <span className="size-[74px] shrink-0 overflow-hidden rounded-lg" style={{ background: `linear-gradient(135deg, ${spec.bg[0]}, ${spec.bg[1]})` }}>
                      <Diagram spec={spec} view="close" cover className="size-full transition-transform duration-300 group-hover:scale-110" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[13px] font-semibold leading-[18px] tall:text-[15px]">{p.name}</b>
                    <span className="line-clamp-2 text-[11.5px] leading-4 text-white/70 tall:text-[13px] tall:leading-[18px]">{p.summary}</span>
                    <span className="mt-1 block truncate text-[11px] leading-4 text-white/55 tall:text-[12px]">{repo(p).replace('https://', '')}</span>
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

function Favorite({ label, href, onClick, look, children }: { label: string; href?: string; onClick?: () => void; look: string; children: ReactNode }) {
  const inside = (
    <>
      <span className={`grid size-[62px] place-items-center rounded-[15px] shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_4px_14px_rgb(0_0_0/0.3)] transition-transform duration-200 group-hover:scale-107 ${look}`}>{children}</span>
      <span className="mt-1.5 text-[12px] leading-4 text-white/80 group-hover:text-white tall:text-[13px]">{label}</span>
    </>
  )
  const shape = 'group mx-auto flex w-[76px] flex-col items-center rounded-xl'
  return (
    <li>
      {href ? <a href={href} {...(href.startsWith('mailto') ? {} : { target: '_blank', rel: 'noreferrer' })} className={shape}>{inside}</a> : <button type="button" onClick={onClick} className={shape}>{inside}</button>}
    </li>
  )
}

/* ---------- pages ---------- */

function Page({ url }: { url: string }) {
  return (
    <>
      <iframe src={url} title={titleOf(url)} referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" className="w-full flex-1 border-0 bg-white" />
      <p className="flex shrink-0 items-center justify-center gap-1.5 bg-[#2b2b2e] py-1 text-[11px] leading-4 text-white/65 tall:flex-wrap tall:gap-y-0 tall:py-1.5 tall:text-[12.5px]">
        Page empty? Some sites don't allow this.
        <a href={url} target="_blank" rel="noreferrer" className="text-[#6cb6ff] underline">Open it in a new tab</a>
      </p>
    </>
  )
}

function Refused({ url }: { url: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
      <img src="/icons/dock-browser.svg" alt="" className="size-16 opacity-60 grayscale" />
      <h2 className="mt-4 text-[20px] font-semibold leading-7">{host(url)} can't be shown here</h2>
      <p className="mt-1 max-w-[380px] text-[13px] leading-5 text-white/65 tall:text-[15px]">This site doesn't let other websites show its pages, so it needs a tab of its own.</p>
      <a href={url} target="_blank" rel="noreferrer" className="mt-4 rounded-md bg-[#0a6ce0] px-3.5 py-1.5 text-[13px] font-medium leading-5 hover:bg-[#1f7df0] tall:rounded-full tall:px-5 tall:py-2.5 tall:text-[15px]">Open in a new tab</a>
    </div>
  )
}

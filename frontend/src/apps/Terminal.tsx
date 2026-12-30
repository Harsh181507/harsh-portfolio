import { memo, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { answer, problem } from '../lib/chat'
import { STACK } from '../lib/files'
import { usePhone } from '../lib/screen'
import { useWindows } from '../lib/windows'
import { columns, paint, stamp, type Act, type Shell } from '../shell/commands'
import { complete, here, promptOf, run, spans, start, type Options, type Span } from '../shell/shell'
import { USER } from '../shell/tree'
import { Lights, Window } from '../ui/Window'

/** One line that was entered, and what it printed. */
type Block = { id: number; prompt: string; line?: string; out: string }

const LINE = 18
/** The AI marks important words with two stars. The Terminal shows them bold. */
const bold = (text: string) => text.replace(/\*\*(.+?)\*\*/g, (_, words: string) => paint('1', words))
const FIRST = 'cat "Tech Stack.txt"'
/** What a phone offers as buttons, because typing there is slow. */
const TAPS = [...STACK.map(([area]) => area), 'Kafka', 'RAG Engine', 'Projects', 'help', 'clear']
let opened = new Date()

/** A new session shows when the last one began, and the tech stack straight away. */
function begin(phone: boolean): { sh: Shell; blocks: Block[] } {
  const first = run(FIRST, start(), { cols: 80, now: new Date() })
  const hello = `Last login: ${stamp(opened)} on ttys000\n${paint('2', phone ? 'Tap a name at the bottom, or tap here to type your own command.' : 'Type any name below, like Backend or Kafka, or type help for all commands.')}\n`
  return { sh: first.sh, blocks: [{ id: 1, prompt: '', out: hello }, { id: 2, prompt: promptOf(start()), line: FIRST, out: first.out }] }
}

export function TerminalWindow() {
  return (
    <Window id="terminal" label="Terminal" w={652} h={476} className="!rounded-[10px] bg-[#1e1e1e]/95 !shadow-[0_24px_60px_rgb(0_0_0/0.55)] backdrop-blur-2xl phone:bg-[#1e1e1e] phone:backdrop-blur-none">
      <Session />
    </Window>
  )
}

function Session() {
  const { state, dispatch } = useWindows()
  const win = state.wins.terminal
  const phone = usePhone() !== null
  const [{ sh, blocks }, set] = useState(() => begin(phone))
  const [text, setText] = useState('')
  const [[from, to], setSel] = useState([0, 0])
  const [focused, setFocused] = useState(false)
  const [busy, setBusy] = useState(false)
  const [menu, setMenu] = useState<(Options & { at: number; tail: string }) | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const probe = useRef<HTMLSpanElement>(null)
  const { cols, rows } = useSize(box, probe)

  const stick = useRef(true)
  const caret = useRef<number | null>(null)
  const past = useRef<{ at: number; draft: string } | null>(null)
  const job = useRef<AbortController | null>(null)
  const talk = useRef<{ role: 'user' | 'assistant'; content: string }[]>([])

  useEffect(() => {
    opened = new Date()
    return () => {
      job.current?.abort()
      window.speechSynthesis?.cancel()
    }
  }, [])
  useEffect(() => {
    if (win?.phase === 'open' && matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true })
  }, [win?.phase, win?.z])
  useLayoutEffect(() => {
    if (caret.current !== null) input.current?.setSelectionRange(caret.current, caret.current)
    caret.current = null
    if (stick.current) box.current!.scrollTop = box.current!.scrollHeight
  }, [blocks, text, from, menu, busy, rows])

  /** Puts text on the line, with the cursor at one place in it. */
  const edit = (next: string, at = next.length) => {
    caret.current = at
    setText(next)
    setSel([at, at])
  }
  const print = (id: number, out: string) => set((s) => ({ ...s, blocks: s.blocks.map((b) => (b.id === id ? { ...b, out } : b)) }))

  const ask = async (question: string, id: number, before: string) => {
    const ctl = (job.current = new AbortController())
    setBusy(true)
    const timer = setTimeout(() => print(id, before + paint('2', 'Waking up my server, this can take up to a minute') + '\n'), 6000)
    let said = ''
    try {
      await answer(question, talk.current.slice(-12), ctl.signal, (t) => {
        clearTimeout(timer)
        said = t
        print(id, before + bold(t))
      })
      if (!ctl.signal.aborted) talk.current.push({ role: 'user', content: question }, { role: 'assistant', content: said })
    } catch (e) {
      if (!ctl.signal.aborted) print(id, `${before}${bold(said)}${said && '\n'}${problem(e)}\n`)
    } finally {
      clearTimeout(timer)
      if (ctl.signal.aborted) print(id, `${before}${bold(said)}^C\n`)
      if (job.current === ctl) job.current = null
      setBusy(false)
    }
  }

  const act = (a: Act, id: number, out: string) => {
    if ('exit' in a) dispatch({ type: 'close', id: 'terminal' })
    else if ('ask' in a) void ask(a.ask, id, out)
    else if ('say' in a) {
      if (!window.speechSynthesis) return print(id, `${out}say: this browser can't read text out loud\n`)
      speechSynthesis.cancel()
      speechSynthesis.speak(new SpeechSynthesisUtterance(a.say))
    } else if ('href' in a.open) window.open(a.open.href, '_blank', 'noopener')
    else if ('picture' in a.open) dispatch({ type: 'picture', id: a.open.picture })
    else if ('app' in a.open) dispatch({ type: 'open', id: a.open.app })
    else dispatch({ type: 'open', id: 'finder', ...a.open })
  }

  const enter = (line = text) => {
    if (busy) return
    const r = run(line, sh, { cols, now: new Date() })
    const id = (blocks.at(-1)?.id ?? 0) + 1
    const block: Block = r.cleared ? { id, prompt: '', out: r.out } : { id, prompt: promptOf(sh), line, out: r.out }
    set({ sh: r.sh, blocks: [...(r.cleared ? [] : blocks), block].slice(-300) })
    past.current = null
    edit('')
    for (const a of r.acts) act(a, id, r.out)
  }

  /** The arrow keys walk through earlier commands and come back to the unfinished one. */
  const recall = (step: number) => {
    const all = sh.history
    const now = past.current ?? { at: all.length, draft: text }
    const at = Math.min(all.length, Math.max(0, now.at + step))
    past.current = { ...now, at }
    edit(all[at] ?? now.draft)
  }

  const tab = () => {
    if (menu) {
      const at = (menu.at + 1) % menu.names.length
      const line = text.slice(0, menu.from) + menu.inserts[at]
      setMenu({ ...menu, at })
      return edit(line + menu.tail, line.length)
    }
    const found = complete(text.slice(0, from), sh)
    const tail = text.slice(to)
    if (found.names.length === 1) {
      const line = text.slice(0, found.from) + found.inserts[0]
      edit(line + tail, line.length)
    } else if (found.names.length) {
      const line = text.slice(0, found.common ? found.from : from) + (found.common ?? '')
      edit(line + tail, line.length)
      setMenu({ ...found, at: -1, tail })
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return
    const ctrl = e.ctrlKey && !e.altKey && !e.metaKey ? e.key.toLowerCase() : ''
    stick.current = true
    if (e.key === 'Tab') {
      if (e.shiftKey || !text.trim() || busy) return // an empty line lets keyboard users move on
      e.preventDefault()
      return tab()
    }
    setMenu(null)
    if (e.key === 'Enter') enter()
    else if (e.key === 'ArrowUp' || ctrl === 'p') recall(-1)
    else if (e.key === 'ArrowDown') recall(1)
    else if (ctrl === 'c') {
      if (from !== to || getSelection()?.toString()) return // something is selected, so this means copy
      window.speechSynthesis?.cancel()
      if (busy) return void job.current?.abort()
      set({ sh, blocks: [...blocks, { id: (blocks.at(-1)?.id ?? 0) + 1, prompt: promptOf(sh), line: `${text}^C`, out: '' }] })
      past.current = null
      edit('')
    } else if (ctrl === 'l' || (e.metaKey && e.key === 'k')) !busy && set({ sh, blocks: [] })
    else if (ctrl === 'a') edit(text, 0)
    else if (ctrl === 'e') edit(text)
    else if (ctrl === 'u') edit(text.slice(to), 0)
    else if (ctrl === 'k') edit(text.slice(0, from), from)
    else if (ctrl === 'w') {
      const start = text.slice(0, from).replace(/\S+\s*$/, '')
      edit(start + text.slice(to), start.length)
    } else if (ctrl === 'd' && !text) dispatch({ type: 'close', id: 'terminal' })
    else return
    e.preventDefault()
  }

  const folder = here(sh.cwd)
  return (
    <>
      <header data-bar className="relative flex h-7 shrink-0 cursor-grab items-center border-b border-black/60 bg-[#38383a] px-2.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] phone:h-11 phone:px-3.5">
        <Lights id="terminal" />
        <h2 className="pointer-events-none absolute inset-x-20 flex items-center justify-center gap-1.5 text-[13px] font-semibold leading-7 text-white/75 phone:left-[88px] phone:right-3">
          <img src="/icons/folder.svg" alt="" className="size-4" />
          <span className="phone:truncate">{folder === '~' ? USER : folder} — {busy ? 'ask' : '-zsh'} — {cols}×{rows}</span>
        </h2>
      </header>
      <div
        ref={box}
        onScroll={(e) => {
          const el = e.currentTarget
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < LINE * 2
        }}
        onClick={() => !getSelection()?.toString() && input.current?.focus({ preventScroll: true })}
        className="scroll relative min-h-0 flex-1 cursor-text select-text whitespace-pre-wrap px-1.5 pb-1.5 pt-1 font-mono text-[13px] leading-[18px] text-[#ececec] [font-variant-ligatures:none] [overflow-wrap:anywhere] [scrollbar-gutter:stable] phone:px-2.5 phone:pt-2 phone:text-[12px]"
      >
        <span aria-hidden className="absolute h-0 w-0 overflow-hidden"><span ref={probe} className="inline-block whitespace-nowrap">{'0'.repeat(100)}</span></span>
        <div role="log" aria-label="Terminal output">
          {blocks.map((b) => <Past key={b.id} b={b} tidy={phone} />)}
        </div>
        <div className="relative">
          {busy ? <Cursor on={focused} /> : (
            <span aria-hidden>
              {promptOf(sh)}
              {text.slice(0, from)}
              {from === to ? <Cursor on={focused}>{text[from]}</Cursor> : <span className="bg-[#3f638b]">{text.slice(from, to)}</span>}
              {text.slice(from === to ? from + 1 : to)}
            </span>
          )}
          <input
            ref={input}
            value={text}
            onChange={(e) => {
              setMenu(null)
              setText(e.target.value)
              setSel([e.target.selectionStart ?? 0, e.target.selectionEnd ?? 0])
            }}
            onSelect={(e) => setSel([e.currentTarget.selectionStart ?? 0, e.currentTarget.selectionEnd ?? 0])}
            onKeyDown={onKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            aria-label="Type a command"
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            className="pointer-events-none absolute bottom-0 left-0 h-[18px] w-full text-[16px] opacity-0"
          />
        </div>
        {menu && !busy && <Choices menu={menu} cols={cols} />}
      </div>
      {phone && (
        <div role="group" aria-label="Commands to tap" className="shrink-0 border-t border-black/60 bg-[#2b2b2d] py-2">
          <div className="row gap-1.5 px-2.5">
            {TAPS.map((t) => (
              <button
                key={t}
                type="button"
                disabled={busy}
                // keeps the keyboard as it is, open or closed
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  stick.current = true
                  enter(t)
                }}
                className="h-9 shrink-0 rounded-[8px] bg-white/10 px-3 font-mono text-[13px] text-white/90 active:bg-white/25 disabled:opacity-50"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

/** How many letters fit across and how many lines down, for the title and for "ls". */
function useSize(box: RefObject<HTMLDivElement | null>, probe: RefObject<HTMLSpanElement | null>) {
  const [size, setSize] = useState({ cols: 80, rows: 24 })
  useEffect(() => {
    const measure = () => {
      const [el, letter] = [box.current, (probe.current?.offsetWidth ?? 0) / 100]
      if (!el?.clientWidth || !letter) return // hidden
      const { paddingLeft, paddingRight, paddingTop, paddingBottom } = getComputedStyle(el)
      const cols = Math.max(20, Math.floor((el.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)) / letter))
      const rows = Math.max(1, Math.floor((el.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)) / LINE))
      setSize((s) => (s.cols === cols && s.rows === rows ? s : { cols, rows }))
    }
    const watch = new ResizeObserver(measure)
    watch.observe(box.current!)
    watch.observe(probe.current!) // its width changes when the font arrives
    return () => watch.disconnect()
  }, [box, probe])
  return size
}

function Cursor({ on, children }: { on: boolean; children?: string }) {
  return <span className={on ? 'blink bg-[#b4b4b4] text-[#1e1e1e]' : 'outline-1 -outline-offset-1 outline-[#9a9a9a]'}>{children || ' '}</span>
}

/** Where the last column of a table starts, so a long line can go on below it. */
const column = (row: string) => /^(?:\S+(?: \S+)*)? {2,}(?=\S)/.exec(row.replace(/\x1b\[[\d;]*m/g, ''))?.[0].length ?? 0

/** `tidy` keeps long lines in their own column, for the narrow window of a phone. */
const Past = memo(function Past({ b, tidy }: { b: Block; tidy?: boolean }) {
  return (
    <>
      {b.line !== undefined && <div>{b.prompt}{b.line}</div>}
      {b.out && b.out.replace(/\n$/, '').split('\n').map((row, i) => (
        // lists keep their second line under the first word
        <div key={i} className={/^[-•] /.test(row) ? 'pl-[2ch] -indent-[2ch]' : undefined} style={tidy && column(row) ? { paddingLeft: `${column(row)}ch`, textIndent: `-${column(row)}ch` } : undefined}>{row ? <Row pieces={spans(row)} /> : ' '}</div>
      ))}
    </>
  )
})

function Row({ pieces }: { pieces: Span[] }) {
  return pieces.map(({ text, color, bold, dim, inverse }, i) => (
    <span key={i} style={{ color }} className={`${bold ? 'font-bold' : ''} ${dim ? 'text-white/60' : ''} ${inverse ? 'bg-[#ececec] !text-[#1e1e1e]' : ''}`}>
      <Linked text={text} />
    </span>
  ))
}

const LINK = /(https?:\/\/[^\s<>()"']+[^\s<>()"'.,;:!?]|[\w.+-]+@[\w-]+\.[\w.-]*\w)/
function Linked({ text }: { text: string }) {
  return text.split(LINK).map((t, i) =>
    i % 2 ? <a key={i} href={t.includes('://') ? t : `mailto:${t}`} {...(t.includes('://') ? { target: '_blank', rel: 'noreferrer' } : {})} className="underline decoration-white/35 underline-offset-2 hover:decoration-current">{t}</a> : t,
  )
}

/** The names Tab can still choose from, under the line. */
function Choices({ menu, cols }: { menu: Options & { at: number }; cols: number }) {
  const shown = menu.names.map((n, i) => (i === menu.at ? paint('7', n) : n.endsWith('/') ? paint('1;34', n.slice(0, -1)) + '/' : n))
  return <Past b={{ id: 0, prompt: '', out: columns(menu.names, cols, shown) }} />
}

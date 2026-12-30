import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { matchText, useChat, type Match, type Msg, type Need } from '../lib/chat'
import { useCopy } from '../lib/copy'
import { usePhone } from '../lib/screen'
import { looksLikeJob, pieces } from '../lib/text'
import { useWindows } from '../lib/windows'
import { Check, Copy, Cross, Dash, Send, Spark, Stop, Trash } from '../ui/icons'
import { Lights, Window } from '../ui/Window'

const FIRST = ['Tell me about yourself', 'Projects you made', 'Why should I hire you?', 'Show your backend skills', "What's your tech stack?"]

export function AskWindow() {
  return (
    <Window id="ask" label="Ask Me" w={400} h={500} className="bg-[#1c1c1e] !font-ui">
      <Chat />
    </Window>
  )
}

function Chat() {
  const focusKey = useWindows().state.wins.ask?.z
  const chat = useChat()
  const { messages, state, slow, jobMode } = chat
  const phone = usePhone() !== null
  const list = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const empty = messages.length === 0 && !jobMode

  // keep the newest line in view, unless the visitor scrolled up to read
  const last = messages.at(-1)
  const carded = useRef(0)
  useLayoutEffect(() => {
    const el = list.current
    if (!el || !stick.current || (empty && state === 'idle')) return
    if (last?.match && state === 'idle' && carded.current !== last.id) {
      // a match card is long, so start at its score instead of its end
      carded.current = last.id
      stick.current = false
      el.scrollTop = (el.lastElementChild as HTMLElement).offsetTop - el.offsetTop - 12
    } else if (phone && !jobMode) {
      // an answer can be longer than a phone's screen, so stay at its start, with the question above it
      const answer = el.lastElementChild as HTMLElement
      const question = answer.previousElementSibling as HTMLElement | null
      const top = Math.max(question?.offsetTop ?? 0, answer.offsetTop - el.clientHeight / 2) - el.offsetTop - 12
      el.scrollTop = Math.max(el.scrollTop, top)
    } else el.scrollTop = el.scrollHeight
  }, [messages, last, state, slow, jobMode, empty, phone])

  const send = (text: string) => {
    stick.current = true
    if (jobMode || looksLikeJob(text)) chat.match(text)
    else chat.ask(text)
  }

  return (
    <>
      <header data-bar className="relative flex h-[37px] shrink-0 cursor-grab items-center border-b border-white/[0.07] bg-[#2a2a2c] px-4 phone:h-12 phone:px-3.5">
        <Lights id="ask" />
        <h2 className="pointer-events-none absolute inset-x-0 flex items-center justify-center gap-2 text-[13px] font-medium leading-[19.5px] text-white/90 phone:text-[16px] phone:font-semibold">
          <Spark className="size-5 p-px text-white/45" />Ask Me
        </h2>
        {!empty && (
          <button type="button" onClick={chat.clear} aria-label="Clear chat" title="Clear chat" className="absolute right-2 grid size-8 place-items-center rounded-md text-white/50 transition-colors hover:bg-white/10 hover:text-white phone:right-1 phone:size-10">
            <Trash className="size-[15px] phone:size-[19px]" />
          </button>
        )}
      </header>

      <div
        ref={list}
        role="log"
        aria-label="Chat"
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60
        }}
        className="scroll flex flex-1 select-text flex-col gap-3 bg-[#1a1a1c] p-4 outline-none"
      >
        {empty && (
          <>
            <p className="text-[14px] font-medium leading-[21px] text-white/80 phone:text-[17px] phone:font-semibold phone:text-white/95">👋 Ask me anything!</p>
            <div className="mt-1 flex flex-col items-start gap-2 phone:gap-2.5">
              {FIRST.map((q) => <Chip key={q} onClick={() => send(q)}>{q}</Chip>)}
              <Chip onClick={chat.startJob}>Match me to a job</Chip>
            </div>
          </>
        )}
        {messages.map((m) => <Bubble key={m.id} m={m} live={state === 'typing' && m === last} />)}
        {jobMode && state === 'idle' && <Reply>Paste the job description below. I'll check it against my resume point by point and give you an honest score.</Reply>}
        {state === 'thinking' && (
          <Reply className="flex items-center gap-2 !py-[9px]">
            <span className="flex gap-1" role="status" aria-label="Thinking"><i className="dot" /><i className="dot [animation-delay:.15s]" /><i className="dot [animation-delay:.3s]" /></span>
            {slow && <span className="text-[12px] text-white/60 phone:text-[14px]">Waking up my server, this can take up to a minute</span>}
          </Reply>
        )}
      </div>

      <Composer busy={state !== 'idle'} jobMode={jobMode} onSend={send} onStop={chat.stop} onCancelJob={chat.cancelJob} focusKey={focusKey} />
    </>
  )
}

function Chip({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="rounded-full border border-white/8 bg-white/6 px-2.5 py-1 text-[14px] leading-5 text-[#E5E5E7] transition-all duration-200 hover:border-white/15 hover:bg-white/12 phone:px-3.5 phone:py-2 phone:text-[15px] phone:active:bg-white/20">
      <span aria-hidden>• </span>{children}
    </button>
  )
}

const BUBBLE = 'rise max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-[13px] leading-[21.125px] [overflow-wrap:anywhere] phone:max-w-[90%] phone:px-3.5 phone:text-[15px] phone:leading-[22px]'

function Reply({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`${BUBBLE} self-start rounded-bl-sm border border-white/5 bg-white/10 text-white/90 ${className}`}>{children}</div>
}

function Bubble({ m, live }: { m: Msg; live: boolean }) {
  const [open, setOpen] = useState(false)
  if (m.role === 'user') {
    const long = m.text.length > 420
    return (
      <div className={`${BUBBLE} self-end rounded-br-sm bg-[#0A6CE0] text-white`}>
        <span className="sr-only">You: </span>
        {long && !open ? m.text.slice(0, 260).trimEnd() + '…' : m.text}
        {long && <button type="button" onClick={() => setOpen(!open)} className="mt-1 block text-[12px] font-semibold underline">{open ? 'Show less' : 'Show all'}</button>}
      </div>
    )
  }
  return (
    <div className="group flex flex-col items-start gap-1">
      {m.match ? <MatchCard m={m.match} /> : (
        <Reply className={m.failed ? '!border-[#ff9f43]/30 !bg-[#ff9f43]/10' : ''}>
          <span className="sr-only">Harsh's AI: </span>
          <Text text={m.text.replace(/[ \t]+$/gm, '').trimEnd()} />
        </Reply>
      )}
      {!live && !m.failed && <CopyButton text={m.match ? matchText(m.match) : m.text.trim()} />}
    </div>
  )
}

function Text({ text }: { text: string }) {
  return pieces(text).map((p, i) =>
    p.href ? <a key={i} href={p.href} {...(p.href.startsWith('mailto') ? {} : { target: '_blank', rel: 'noreferrer' })} className="text-[#6cb6ff] underline underline-offset-2">{p.text}</a>
    : p.bold ? <strong key={i}>{p.text}</strong>
    : <Fragment key={i}>{p.text}</Fragment>,
  )
}

function CopyButton({ text }: { text: string }) {
  const [done, copy] = useCopy()
  return (
    <button
      type="button"
      onClick={() => copy(text)}
      aria-label={done ? 'Copied' : 'Copy this answer'}
      className="flex h-6 items-center gap-1 rounded px-1.5 text-[11px] text-white/55 opacity-0 transition-opacity hover:text-white focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100 phone:h-8 phone:text-[13px]"
    >
      {done ? <Check className="size-3" /> : <Copy className="size-3" />}
      {done ? 'Copied' : 'Copy'}
    </button>
  )
}

/* ---------- job match ---------- */

const GROUPS: { status: Need['status']; title: string; icon: typeof Check; color: string }[] = [
  { status: 'proven', title: 'Proven in projects or work', icon: Check, color: 'text-[#34d058]' },
  { status: 'listed', title: 'Partly, or only listed', icon: Dash, color: 'text-[#ffb340]' },
  { status: 'missing', title: 'Not on my resume', icon: Cross, color: 'text-[#ff7b72]' },
]

function MatchCard({ m }: { m: Match }) {
  const color = m.score >= 75 ? '#34d058' : m.score >= 50 ? '#ffb340' : '#ff7b72'
  const around = 2 * Math.PI * 25
  return (
    <div className="rise w-full rounded-2xl rounded-bl-sm border border-white/8 bg-white/7 p-4 text-[13px] leading-5 text-white/90 phone:text-[15px] phone:leading-[22px]">
      <div className="flex items-center gap-3.5">
        <svg viewBox="0 0 60 60" className="size-[62px] shrink-0" role="img" aria-label={`${m.score}% match`}>
          <circle cx="30" cy="30" r="25" fill="none" stroke="#fff" strokeOpacity=".12" strokeWidth="6" />
          <circle cx="30" cy="30" r="25" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(around * m.score) / 100} ${around}`} transform="rotate(-90 30 30)" />
          <text x="30" y="35" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff">{m.score}%</text>
        </svg>
        <div className="min-w-0">
          <p className="text-[16px] font-semibold leading-6">{m.label}</p>
          {m.role && <p className="text-[12px] leading-[17px] phone:text-[13.5px] text-white/60">{m.role}</p>}
          <p className="text-[12px] leading-[17px] phone:text-[13.5px]" style={{ color }}>{m.interview}</p>
        </div>
      </div>
      <p className="mt-3">{m.verdict}</p>
      {GROUPS.map(({ status, title, icon: Icon, color }) => {
        const needs = m.requirements.filter((r) => r.status === status)
        return needs.length > 0 && (
          <section key={status} className="mt-3.5">
            <h3 className="text-[12px] font-semibold text-white/60 phone:text-[13.5px]">{title} ({needs.length})</h3>
            <ul className="mt-1 grid gap-1.5">
              {needs.map((r) => (
                <li key={r.name} className="flex gap-2">
                  <Icon className={`mt-1 size-3 shrink-0 ${color}`} strokeWidth={3} />
                  <span className="min-w-0"><b className="font-semibold">{r.name}</b> <span className="text-[12px] text-white/60 phone:text-[13.5px]">{r.optional && '(nice to have) '}{r.note}</span></span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {m.strengths.length > 0 && (
        <section className="mt-3.5">
          <h3 className="text-[12px] font-semibold text-white/60 phone:text-[13.5px]">Best reasons to talk to me</h3>
          <ul className="mt-1 grid gap-1">{m.strengths.map((s) => <li key={s}>• {s}</li>)}</ul>
        </section>
      )}
    </div>
  )
}

/* ---------- input ---------- */

function Composer({ busy, jobMode, onSend, onStop, onCancelJob, focusKey }: { busy: boolean; jobMode: boolean; onSend: (t: string) => void; onStop: () => void; onCancelJob: () => void; focusKey?: number }) {
  const [text, setText] = useState('')
  const input = useRef<HTMLTextAreaElement>(null)
  // a phone has no Shift key to hold, so there Enter makes a new line in a job description
  const lines = usePhone() !== null && jobMode
  const max = jobMode || text.length > 2000 ? 15000 : 2000
  const short = jobMode && text.trim().length > 0 && text.trim().length < 40
  const ready = Boolean(text.trim()) && !short

  useEffect(() => {
    // on a phone the keyboard would jump up, so only computers get the cursor straight away
    if (matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true })
  }, [focusKey, jobMode])

  useLayoutEffect(() => {
    const el = input.current!
    el.style.height = '0'
    el.style.height = `${Math.min(jobMode ? 150 : 104, Math.max(jobMode ? 84 : 38, el.scrollHeight + 2))}px`
  }, [text, jobMode])

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    if (busy || !ready) return
    onSend(text.trim().slice(0, 15000))
    setText('')
  }
  return (
    <form onSubmit={submit} className="shrink-0 border-t border-white/[0.07] bg-[#1c1c1e] p-3">
      <div className="relative flex items-end">
        <textarea
          ref={input}
          rows={1}
          value={text}
          maxLength={15000}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !lines && !e.nativeEvent.isComposing) submit(e)
          }}
          enterKeyHint={lines ? 'enter' : 'send'}
          aria-label={jobMode ? 'Job description' : 'Your question'}
          placeholder={jobMode ? 'Paste the job description...' : 'Type a message...'}
          className="scroll w-full resize-none rounded-[19px] border border-white/10 bg-white/5 py-2 pl-4 pr-11 text-[13px] leading-5 text-white outline-none transition-colors placeholder:text-white/50 focus:border-white/25 phone:py-[10px] phone:pl-[18px] phone:leading-[22px] pointer-coarse:text-[16px]"
        />
        {/* the cursor stays in the field when Send is pressed, and so does a phone's keyboard */}
        {busy ? (
          <button type="button" onClick={onStop} aria-label="Stop" title="Stop" className="absolute bottom-1.5 right-2 grid size-[26px] place-items-center rounded-full bg-white/15 after:absolute after:-inset-2 after:content-['']"><Stop className="size-3.5" /></button>
        ) : (
          <button type="submit" disabled={!ready} onMouseDown={(e) => e.preventDefault()} aria-label="Send" title="Send" className="absolute bottom-1.5 right-2 grid size-[26px] place-items-center rounded-full bg-[#0A6CE0] transition-colors after:absolute after:-inset-2 after:content-[''] disabled:cursor-default disabled:bg-white/10 disabled:opacity-60"><Send className="size-3.5" /></button>
        )}
      </div>
      {jobMode && (
        <p className="mt-1.5 flex justify-between px-2 text-[11px] leading-4 text-white/60 phone:text-[13px] phone:leading-5">
          <span>{short ? 'A little more text, please' : lines ? 'Paste it, then tap the arrow' : 'Enter to check, Shift + Enter for a new line'}</span>
          <button type="button" onClick={onCancelJob} className="underline hover:text-white">Cancel</button>
        </p>
      )}
      {text.length > max - 1 && <p className="mt-1.5 px-2 text-[11px] text-[#ffb340]">That's the longest text I can read.</p>}
    </form>
  )
}

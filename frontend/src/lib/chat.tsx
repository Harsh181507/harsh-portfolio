import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { profile } from './profile'

export type Need = { name: string; optional: boolean; status: 'proven' | 'listed' | 'missing'; source: string; note: string }
export type Match = {
  is_job: boolean
  role: string
  score: number
  label: string
  interview: string
  verdict: string
  strengths: string[]
  requirements: Need[]
}
export type Msg = { id: number; role: 'user' | 'assistant'; text: string; match?: Match; failed?: boolean }

const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const KEY = 'harsh-chat'
const OFFLINE = `I can't reach my AI right now. Please try again in a moment, or email me at ${profile.contact.email}.`
const NOT_A_JOB = "That doesn't look like a job description. Paste the full post, with the requirements, and I'll check it."

class Refused extends Error {}

/** What earlier messages look like to the AI. A match card becomes one line per group. */
export function asHistory(messages: Msg[]) {
  return messages
    .filter((m) => !m.failed && (m.text || m.match))
    .slice(-12)
    .map((m) => ({ role: m.role, content: (m.match ? matchText(m.match) : m.text).slice(0, 4000) }))
}

export function matchText(m: Match): string {
  const names = (s: Need['status']) => m.requirements.filter((r) => r.status === s).map((r) => r.name).join(', ') || 'none'
  return [
    `Job match for ${m.role || 'this role'}: ${m.score}% (${m.label}). ${m.interview}`,
    m.verdict,
    `Proven: ${names('proven')}`,
    `On my resume, but no project shows it: ${names('listed')}`,
    `Not on my resume: ${names('missing')}`,
    `Strengths: ${m.strengths.join(' | ')}`,
  ].join('\n')
}

async function post(path: string, body: unknown, signal: AbortSignal): Promise<Response> {
  const r = await fetch(API + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (r.ok) return r
  const detail = await r.json().then((j) => j?.detail).catch(() => null)
  throw new Refused(typeof detail === 'string' ? detail : OFFLINE)
}

const nextFrame = () =>
  new Promise<void>((done) => (document.hidden ? void setTimeout(done, 40) : void requestAnimationFrame(() => done())))

/** Asks the AI and hands over the answer as it grows, typed out at an even pace. */
export async function answer(message: string, history: ReturnType<typeof asHistory>, signal: AbortSignal, onText: (text: string) => void) {
  const r = await post('/api/chat', { message, history }, signal)
  const reader = r.body!.pipeThrough(new TextDecoderStream()).getReader()
  let full = ''
  let shown = 0
  let ended = false
  const reading = (async () => {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      full += value
    }
  })().finally(() => (ended = true))
  reading.catch(() => {})
  // the answer arrives in bursts, so type it out at an even pace
  while (!signal.aborted && (!ended || shown < full.length)) {
    if (shown < full.length) {
      shown = Math.min(full.length, shown + Math.max(2, Math.ceil((full.length - shown) / 16)))
      onText(full.slice(0, shown))
    }
    await nextFrame()
  }
  if (signal.aborted) return void reader.cancel().catch(() => {})
  await reading
  if (!full.trim()) throw new Refused(OFFLINE)
}

/** What to tell the visitor when a request failed. */
export const problem = (e: unknown) => (e instanceof Refused ? e.message : OFFLINE)

type Chat = {
  messages: Msg[]
  /** Waiting for the first word, typing it out, or nothing going on. */
  state: 'idle' | 'thinking' | 'typing'
  slow: boolean
  jobMode: boolean
  ask: (text: string) => void
  match: (job: string) => void
  startJob: () => void
  cancelJob: () => void
  stop: () => void
  clear: () => void
}

const Ctx = createContext<Chat | null>(null)

const load = (): Msg[] => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Msg[]>(load)
  const [state, setState] = useState<Chat['state']>('idle')
  const [slow, setSlow] = useState(false)
  const [jobMode, setJobMode] = useState(false)
  const run = useRef<AbortController | null>(null)
  const now = useRef(messages)
  now.current = messages

  useEffect(() => {
    if (state !== 'idle') return
    try {
      sessionStorage.setItem(KEY, JSON.stringify(messages.slice(-40)))
    } catch {
      // private windows may refuse storage, the chat still works
    }
  }, [messages, state])

  const add = useCallback((m: Omit<Msg, 'id'>) => {
    const id = (now.current.at(-1)?.id ?? 0) + 1
    now.current = [...now.current, { ...m, id }]
    setMessages(now.current)
    return id
  }, [])

  /** Shared start, slow hint, errors and end of a request. */
  const work = useCallback(
    async (shown: string, job: (signal: AbortSignal, before: Msg[]) => Promise<void>) => {
      if (run.current) return
      const before = now.current
      add({ role: 'user', text: shown })
      const ctl = (run.current = new AbortController())
      setState('thinking')
      const timer = setTimeout(() => setSlow(true), 6000)
      try {
        await job(ctl.signal, before)
      } catch (e) {
        if (!ctl.signal.aborted) add({ role: 'assistant', text: problem(e), failed: true })
      } finally {
        clearTimeout(timer)
        if (run.current === ctl) {
          run.current = null
          setSlow(false)
          setState('idle')
        }
      }
    },
    [add],
  )

  const ask = useCallback(
    (text: string) =>
      void work(text, async (signal, before) => {
        let id = 0
        await answer(text, asHistory(before), signal, (text) => {
          if (!id) {
            id = add({ role: 'assistant', text })
            setState('typing')
          } else setMessages((now.current = now.current.map((m) => (m.id === id ? { ...m, text } : m))))
        })
      }),
    [add, work],
  )

  const match = useCallback(
    (job: string) => {
      setJobMode(false)
      void work(job, async (signal) => {
        const m: Match = await (await post('/api/match', { job_description: job }, signal)).json()
        add(m.is_job ? { role: 'assistant', text: '', match: m } : { role: 'assistant', text: NOT_A_JOB, failed: true })
      })
    },
    [add, work],
  )

  const stop = useCallback(() => {
    run.current?.abort()
  }, [])

  const clear = useCallback(() => {
    run.current?.abort()
    run.current = null
    now.current = []
    setMessages([])
    setState('idle')
    setSlow(false)
    setJobMode(false)
  }, [])

  const value = useMemo<Chat>(
    () => ({
      messages, state, slow, jobMode, ask, match, stop, clear,
      startJob: () => setJobMode(true),
      cancelJob: () => setJobMode(false),
    }),
    [messages, state, slow, jobMode, ask, match, stop, clear],
  )
  return <Ctx value={value}>{children}</Ctx>
}

export function useChat() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useChat needs ChatProvider')
  return v
}

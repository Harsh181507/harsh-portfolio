// A small zsh for the Terminal window. It only knows the files in tree.ts,
// so nothing typed there can reach the visitor's computer.
import { ALIASES, COMMANDS, Halt, own, wild, type Act, type Ctx, type Shell } from './commands'
import { NAMES, reply } from './names'
import { at, HOME, USER, visible } from './tree'

export type Env = { cols: number; now: Date }
export type Result = { sh: Shell; out: string; acts: Act[]; cleared: boolean }

export const start = (): Shell => ({ cwd: HOME, before: HOME, code: 0, history: [] })
/** The folder's name as the prompt shows it. */
export const here = (cwd: string) => (cwd === HOME ? '~' : cwd.split('/').pop() || '/')
export const promptOf = (sh: Shell) => `${USER}@portfolio ${here(sh.cwd)} % `

/* ---------- reading a line ---------- */

type Token = { op: string } | { word: string }
// quoted wildcards are parked on private characters, so only bare ones match files
const hide = (s: string) => s.replace(/[*?[\]]/g, (ch) => String.fromCharCode(0xe000 + ch.charCodeAt(0)))
const show = (s: string) => s.replace(/[\ue000-\ue0ff]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xe000))

const fill = (text: string, sh: Shell) =>
  text.replace(/\$(?:\{(\w+)\}|(\w+|\?))/g, (_, a, b) => {
    const known: Record<string, string> = { HOME, USER, PWD: sh.cwd, OLDPWD: sh.before, SHELL: '/bin/zsh', '?': String(sh.code) }
    return own(known, a ?? b) ?? ''
  })

/** Where a quote ends, or -1. A lone quote counts as plain text, so "ask what's new" works. */
function closing(line: string, i: number): number {
  for (let j = i + 1; j < line.length; j++) {
    if (line[j] === '\\' && line[i] === '"') j++
    else if (line[j] === line[i]) return j
  }
  return -1
}

function read(line: string, sh: Shell): Token[] {
  const out: Token[] = []
  const word = { text: '', open: false }
  const add = (s: string) => {
    word.text += s
    word.open = true
  }
  const end = () => {
    if (word.open) out.push({ word: word.text })
    word.text = ''
    word.open = false
  }
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    const rest = line.slice(i)
    const op = /^(\|\||&&|>>|[|;<>])/.exec(rest)?.[0]
    const variable = /^\$(\w+|\{\w+\}|\?)/.exec(rest)?.[0]
    const close = ch === '"' || ch === "'" ? closing(line, i) : -1
    if (/\s/.test(ch)) end()
    else if (op) {
      end()
      out.push({ op })
      i += op.length - 1
    } else if (ch === '\\' && i + 1 < line.length) add(hide(line[++i]))
    else if (close > 0) {
      const inside = line.slice(i + 1, close)
      add(hide(ch === '"' ? fill(inside.replace(/\\(["\\])/g, '$1'), sh) : inside))
      i = close
    } else if (variable) {
      add(fill(variable, sh))
      i += variable.length - 1
    } else if (ch === '~' && !word.open && /^~(\/|\s|$)/.test(rest)) add(HOME)
    else add(ch)
  }
  end()
  return out
}

type Simple = { words: string[]; from?: string; to?: string }
type Step = { after: string; pipe: Simple[] }

/** Groups the words into commands, pipes and chains. Returns the odd piece when it can't. */
function group(tokens: Token[]): Step[] | string {
  const steps: Step[] = []
  let step: Step = { after: ';', pipe: [{ words: [] }] }
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    const now = step.pipe.at(-1)!
    if ('word' in t) now.words.push(t.word)
    else if (/^[<>]/.test(t.op)) {
      const next = tokens[++i]
      if (!next || 'op' in next) return next ? next.op : '\\n'
      now[t.op === '<' ? 'from' : 'to'] = show(next.word)
    } else if (!now.words.length && !now.to) return t.op
    else if (t.op === '|') step.pipe.push({ words: [] })
    else {
      steps.push(step)
      step = { after: t.op, pipe: [{ words: [] }] }
    }
  }
  const unfinished = !step.pipe.at(-1)!.words.length
  if (unfinished && (step.pipe.length > 1 || step.after !== ';')) return '\\n'
  return unfinished ? steps : [...steps, step]
}

/** Files that match a bare wildcard, or null when the word has none. */
function expand(word: string, sh: Shell): string[] | null {
  if (!/[*?]|\[.+\]/.test(word)) return null
  let found = [word.startsWith('/') ? '/' : '']
  for (const part of word.split('/').filter(Boolean))
    found = found.flatMap((base) => {
      if (!/[*?[]/.test(part)) return at(sh.cwd, base + show(part)) ? [`${base}${show(part)}/`] : []
      const dir = at(sh.cwd, base || '.')
      return dir ? visible(dir.entry, part.startsWith('.')).filter((e) => wild(show(part)).test(e.name)).map((e) => `${base}${e.name}/`) : []
    })
  return found.map((f) => f.replace(/\/$/, ''))
}

/* ---------- running it ---------- */

/** These take the words as they are, or keep a wildcard that matches nothing. */
const RAW = new Set(['ask', 'say', 'find'])
const KEEP = new Set(['echo', 'grep'])

export function run(input: string, before: Shell, env: Env): Result {
  const sh = { ...before }
  const result: Result = { sh, out: '', acts: [], cleared: false }
  const line = input.trim().replace(/!!/g, before.history.at(-1) ?? '')
  if (!line) return result
  if (line !== input.trim()) result.out += line + '\n'
  sh.history = [...before.history, line].slice(-500)
  const fail = (message: string) => void (result.out += message + '\n')

  const call = ({ words, from, to }: Simple, stdin: string | null, tty: boolean): string => {
    let out = ''
    const c: Ctx = {
      ...env, sh, stdin, tty, name: '', args: [], code: 0,
      write: (text) => void (tty ? (result.out += text) : (out += text)),
      fail: (message) => {
        c.code = 1
        fail(message)
      },
      act: (a) => void result.acts.push(a),
      clear: () => {
        result.out = ''
        result.cleared = true
      },
    }
    const done = () => {
      sh.code = c.code
      return out
    }
    if (to) return c.fail(`zsh: read-only file system: ${to}`), done()
    if (from) {
      const f = at(sh.cwd, from)
      if (f?.entry.text === undefined) return c.fail(`zsh: no such file or directory: ${from}`), done()
      c.stdin = f.entry.text
    }
    const typed = show(words[0] ?? '')
    const [first, ...extra] = own(ALIASES, typed) ?? [typed]
    c.name = first.toLowerCase() // the disk ignores capital letters, so LS works too, like on a Mac
    const command = own(COMMANDS, c.name)
    if (!command) {
      const whole = words.map(show).join(' ')
      if (reply(c, whole)) return done()
      c.fail(typed.includes('/') ? `zsh: no such file or directory: ${typed}` : `zsh: command not found: ${typed}`)
      if (words.length > 2 && tty) fail(`\x1b[2mTo ask my AI, start with ask: ask ${whole}\x1b[0m`)
      c.code = 127
      return done()
    }
    c.args = [...extra]
    for (const w of words.slice(1)) {
      const files = RAW.has(c.name) ? null : expand(w, sh)
      if (files && !files.length && !KEEP.has(c.name)) return c.fail(`zsh: no matches found: ${show(w)}`), done()
      c.args.push(...(files?.length ? files : [show(w)]))
    }
    if (c.args.includes('--help') && !RAW.has(c.name) && !KEEP.has(c.name)) {
      c.args = [c.name]
      COMMANDS.man.run(c)
      return done()
    }
    try {
      command.run(c)
    } catch (e) {
      if (!(e instanceof Halt)) throw e
    }
    return done()
  }

  // questions often have apostrophes, question marks and brackets, so they skip the rules above
  const plain = /^(ask|say)\s+(.+)$/i.exec(line)
  if (plain && !/^(["']).*\1\s*[|&;]/.test(plain[2])) {
    call({ words: [plain[1], hide(plain[2].replace(/^(["'])(.*)\1$/, '$2'))] }, null, true)
    return result
  }

  const steps = group(read(line, sh))
  if (typeof steps === 'string') {
    fail(`zsh: parse error near \`${steps}'`)
    sh.code = 1
    return result
  }
  for (const { after, pipe } of steps) {
    if ((after === '&&' && sh.code) || (after === '||' && !sh.code)) continue
    let text: string | null = null
    pipe.forEach((p, i) => (text = call(p, text, i === pipe.length - 1)))
  }
  return result
}

/* ---------- the Tab key ---------- */

export type Options = {
  /** Where the word being typed starts. */
  from: number
  names: string[]
  /** What replaces the word, one for each name. */
  inserts: string[]
  /** What all names have in common, if that is more than was typed. */
  common?: string
}

const escape = (s: string) => s.replace(/[\s&'"()|;<>*?$\\`!#[\]]/g, '\\$&')

/** Ways to finish the last word of a line. */
export function complete(line: string, sh: Shell): Options {
  let begin = 0 // where this command starts, after a pipe or &&
  let from = 0
  let quote = ''
  let word = ''
  let words: string[] = []
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quote) {
      if (ch === quote) quote = ''
      else word += ch
    } else if (ch === '\\') word += line[++i] ?? ''
    else if (ch === '"' || ch === "'") quote = ch
    else if (/[|;<>]/.test(ch) || line.startsWith('&&', i)) {
      if (ch === '&') i++
      words = []
      word = ''
      begin = from = i + 1
    } else if (ch === ' ') {
      if (word) words.push(word)
      word = ''
      from = i + 1
    } else word += ch
  }
  const none: Options = { from, names: [], inserts: [] }
  const command = words[0]?.toLowerCase()
  if (command && (command === 'ask' || command === 'say' || command === 'echo')) return none
  const starts = (name: string, typed: string) => name.toLowerCase().startsWith(typed.toLowerCase())

  // names like "Dev Tools" have a space in them
  const typed = line.slice(begin).trimStart()
  const spaced = words.length ? NAMES.filter((n) => starts(n, typed)) : []
  if (spaced.length) return { from: line.length - typed.length, names: spaced, inserts: spaced.map((n) => n + ' '), common: shared(spaced, typed) }

  const asksCommand = !words.length ? !word.includes('/') : ['man', 'which', 'help'].includes(command!)
  if (asksCommand) {
    const names = [...Object.keys(COMMANDS), ...Object.keys(ALIASES), ...(words.length ? [] : NAMES)].filter((n) => starts(n, word)).sort((a, b) => a.localeCompare(b))
    if (names.length) return { from, names, inserts: names.map((n) => n + ' '), common: shared(names, word) }
  }

  const cut = word.lastIndexOf('/') + 1
  const [head, base] = [word.slice(0, cut), word.slice(cut)]
  const dir = at(sh.cwd, head.replace(/^~(?=\/)/, HOME) || '.')
  if (!dir) return none
  const found = visible(dir.entry, base.startsWith('.')).filter((e) => starts(e.name, base) && (command !== 'cd' || e.items))
  const write = (name: string, end: string) => (quote ? quote + head + name + (end === ' ' ? quote + ' ' : end) : escape(head) + escape(name) + end)
  const names = found.map((e) => e.name + (e.items ? '/' : ''))
  const more = shared(found.map((e) => e.name), base)
  return { from, names, inserts: found.map((e) => write(e.name, e.items ? '/' : ' ')), common: more && write(more, '') }
}

/** The longest start that all names share, if it is longer than what was typed. */
function shared(names: string[], typed: string): string | undefined {
  let n = typed.length
  while (names.length && names.every((x) => x.length > n && x[n].toLowerCase() === names[0][n].toLowerCase())) n++
  return n > typed.length ? names[0].slice(0, n) : undefined
}

/* ---------- colours ---------- */

export type Span = { text: string; color?: string; bold?: boolean; dim?: boolean; inverse?: boolean }
/** Terminal colours, light enough to read on the dark window. */
const COLORS: Record<number, string> = { 31: '#ff7b72', 32: '#5bd778', 33: '#ffd866', 34: '#6cb2ff', 35: '#d6a0ff', 36: '#62d6e8' }

/** Splits output with colour codes into plain pieces. */
export function spans(text: string): Span[] {
  const out: Span[] = []
  let style: Omit<Span, 'text'> = {}
  for (const piece of text.split(/(\x1b\[[\d;]*m)/)) {
    const codes = /^\x1b\[([\d;]*)m$/.exec(piece)?.[1]
    if (codes === undefined) {
      if (piece) out.push({ text: piece, ...style })
      continue
    }
    for (const n of (codes || '0').split(';').map(Number)) {
      if (n === 0) style = {}
      else if (n === 1) style = { ...style, bold: true }
      else if (n === 2) style = { ...style, dim: true }
      else if (n === 7) style = { ...style, inverse: true }
      else if (COLORS[n]) style = { ...style, color: COLORS[n] }
    }
  }
  return out
}

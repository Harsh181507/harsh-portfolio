import { APPS, at, HOME, short, USER, visible, type Entry, type Found, type Target } from './tree'
import type { AppId } from '../lib/windows'

/** What the shell remembers between two lines. */
export type Shell = { cwd: string; before: string; code: number; history: string[] }
/** Things only the page can do: open a window or a link, speak, ask the AI, close. */
export type Act = { open: Target } | { say: string } | { ask: string } | { exit: true }

export type Ctx = {
  name: string
  args: string[]
  /** What the command before the pipe printed, or null when there was none. */
  stdin: string | null
  /** True when the output goes to the screen and not into a pipe. */
  tty: boolean
  cols: number
  now: Date
  sh: Shell
  code: number
  write: (text: string) => void
  fail: (message: string) => void
  act: (a: Act) => void
  clear: () => void
}
type Command = { use: string; about: string; bin?: string; run: (c: Ctx) => void }

/** Looks a typed name up without tripping over JavaScript's own names, like "constructor". */
export const own = <T>(all: Record<string, T>, name: string): T | undefined => (Object.hasOwn(all, name) ? all[name] : undefined)

/** Ends a command early, after its message was printed. */
export class Halt extends Error {}

export const paint = (code: string, text: string) => `\x1b[${code}m${text}\x1b[0m`
const FOLDER = '1;34'
const HIT = '1;31'
const say = (e: Entry, tty: boolean) => (tty && e.items ? paint(FOLDER, e.name) : e.name)
const rows = (text: string) => (text ? text.replace(/\n$/, '').split('\n') : [])
const literal = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function stop(c: Ctx, message: string): never {
  c.fail(message)
  throw new Halt()
}
const usage = (c: Ctx) => stop(c, `usage: ${COMMANDS[c.name].use}`)

/** Splits "-la Projects" into its letters and the names after it. */
function flags(c: Ctx, letters: string): [Set<string>, string[]] {
  const on = new Set<string>()
  const rest: string[] = []
  c.args.forEach((a, i) => {
    if (!/^-./.test(a) || c.args.slice(0, i).includes('--')) rest.push(a)
    else if (a !== '--')
      for (const l of a.slice(1)) {
        if (!letters.includes(l)) stop(c, `${c.name}: invalid option -- ${l}\nusage: ${COMMANDS[c.name].use}`)
        on.add(l)
      }
  })
  return [on, rest]
}

/** Visitors forget the quotes, so "cat About Me.txt" is read as one name when only that exists. */
const names = (c: Ctx, args: string[]) => {
  const whole = args.join(' ')
  return args.length > 1 && !args.some((a) => at(c.sh.cwd, a)) && at(c.sh.cwd, whole) ? [whole] : args
}

/** The text of every named file, or of whatever came through the pipe. */
function inputs(c: Ctx, args: string[]): { name: string; text: string }[] {
  if (!args.length) {
    if (c.stdin === null) return stop(c, `${c.name}: which file? For example: ${c.name} "About Me.txt"`)
    return [{ name: '', text: c.stdin }]
  }
  return names(c, args).flatMap((name) => {
    const f = at(c.sh.cwd, name)
    if (!f) c.fail(`${c.name}: ${name}: No such file or directory`)
    else if (f.entry.items) c.fail(`${c.name}: ${name}: Is a directory`)
    else if (f.entry.text === undefined) c.fail(`${c.name}: ${name}: not a text file, try: open ${quote(name)}`)
    else return [{ name, text: f.entry.text }]
    return []
  })
}
export const quote = (name: string) => (/[^\w./~-]/.test(name) ? `"${name}"` : name)

/** Every file and folder below a place, with its path written the way it was asked for. */
export function* walk(path: string, e: Entry): Generator<[string, Entry]> {
  yield [path, e]
  for (const k of e.items ?? []) yield* walk(`${path.replace(/\/$/, '')}/${k.name}`, k)
}

/** Columns like ls prints them: filled downwards, on tab stops of 8. */
export function columns(plain: string[], cols: number, shown = plain): string {
  const width = (Math.floor(Math.max(...plain.map((n) => n.length)) / 8) + 1) * 8
  const high = Math.ceil(plain.length / Math.max(1, Math.floor(cols / width)))
  let out = ''
  for (let r = 0; r < high; r++) {
    for (let i = r; i < plain.length; i += high) out += shown[i] + (i + high < plain.length ? ' '.repeat(width - plain[i].length) : '')
    out += '\n'
  }
  return out
}

const two = (n: number) => String(n).padStart(2, '0')
const part = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', o).format(d)
const zone = (d: Date) => new Intl.DateTimeFormat('en-US', { timeZoneName: 'short' }).formatToParts(d).find((p) => p.type === 'timeZoneName')!.value
const clock = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`
/** "Wed Dec 30 12:14:08" */
export const stamp = (d: Date) => `${part(d, { weekday: 'short' })} ${part(d, { month: 'short' })} ${String(d.getDate()).padStart(2)} ${clock(d)}`

function ls(c: Ctx) {
  const [on, rest] = flags(c, '1AFGRadhlprt')
  const list = (all: Entry[], self?: Entry) => {
    let shown = on.has('r') ? [...all].reverse() : all
    if (on.has('a') && self) shown = [{ ...self, name: '.' }, { ...self, name: '..' }, ...shown]
    if (!shown.length) return
    const label = (e: Entry, tty: boolean) => say(e, tty) + (e.items && (on.has('F') || on.has('p')) ? '/' : '')
    if (!on.has('l')) {
      if (on.has('1') || !c.tty) c.write(shown.map((e) => label(e, c.tty) + '\n').join(''))
      else c.write(columns(shown.map((e) => label(e, false)), c.cols, shown.map((e) => label(e, true))))
      return
    }
    const size = (e: Entry) => (!on.has('h') ? String(e.size) : e.size < 1000 ? `${e.size}B` : `${(e.size / 1024).toFixed(e.size < 10240 ? 1 : 0)}K`)
    const links = (e: Entry) => String(e.items ? e.items.length + 2 : 1)
    const wide = (f: (e: Entry) => string) => Math.max(...shown.map((e) => f(e).length))
    const [l, s] = [wide(links), wide(size)]
    const day = new Date(__BUILT__)
    const date = `${part(day, { month: 'short' })} ${String(day.getDate()).padStart(2)} ${two(day.getHours())}:${two(day.getMinutes())}`
    if (self) c.write(`total ${shown.reduce((n, e) => n + (e.items ? 0 : Math.ceil(e.size / 4096) * 8), 0)}\n`)
    for (const e of shown) c.write(`${e.items ? 'drwxr-xr-x' : '-rw-r--r--'}  ${links(e).padStart(l)} ${USER}  staff  ${size(e).padStart(s)} ${date} ${label(e, c.tty)}\n`)
  }

  const found: Found[] = []
  for (const name of names(c, rest.length ? rest : ['.'])) {
    const f = at(c.sh.cwd, name)
    if (f) found.push({ path: name, entry: f.entry })
    else c.fail(`ls: ${name}: No such file or directory`)
  }
  const single = (f: Found) => !f.entry.items || on.has('d')
  const files = found.filter(single)
  list(files.map((f) => ({ ...f.entry, name: f.path })))
  let first = files.length === 0
  const show = (path: string, e: Entry, title: boolean) => {
    if (title) c.write(`${first ? '' : '\n'}${path}:\n`)
    first = false
    const inside = visible(e, on.has('a') || on.has('A'))
    list(inside, e)
    if (on.has('R')) for (const k of inside) if (k.items) show(`${path}/${k.name}`, k, true)
  }
  for (const f of found.filter((f) => !single(f))) show(f.path, f.entry, found.length > 1)
}

function cd(c: Ctx) {
  const [name = HOME] = names(c, c.args)
  const back = name === '-'
  const f = at(c.sh.cwd, back ? c.sh.before : name)
  if (names(c, c.args).length > 1) return c.fail('cd: too many arguments')
  if (!f) return c.fail(`cd: no such file or directory: ${name}`)
  if (!f.entry.items) return c.fail(`cd: not a directory: ${name}`)
  c.sh.before = c.sh.cwd
  c.sh.cwd = f.path
  if (back) c.write(short(f.path) + '\n')
}

/** Other names people know these apps by. */
const ALSO: Record<string, AppId> = { safari: 'browser', chrome: 'browser', 'google chrome': 'browser', photos: 'gallery', contacts: 'contact', mail: 'contact', messages: 'ask' }

export function appNamed(name: string): AppId | undefined {
  const plain = name.toLowerCase().replace(/\.app$/, '')
  return (Object.keys(APPS) as AppId[]).find((id) => APPS[id].toLowerCase() === plain) ?? own(ALSO, plain)
}

function open(c: Ctx) {
  if (!c.args.length) return usage(c)
  if (c.args[0] === '-a') {
    const asked = c.args.slice(1).join(' ')
    const app = appNamed(asked)
    return app ? c.act({ open: { app } }) : c.fail(`Unable to find application named '${asked}'`)
  }
  for (const name of names(c, c.args)) {
    const f = at(c.sh.cwd, name)
    if (/^https?:\/\/\S+\.\S/.test(name)) c.act({ open: { href: name } })
    else if (f) c.act({ open: f.entry.target })
    else c.fail(`The file ${name.startsWith('/') ? '' : c.sh.cwd + '/'}${name} does not exist.`)
  }
}

function grep(c: Ctx) {
  const [on, [pattern, ...rest]] = flags(c, 'EFHRchilnorvw')
  if (pattern === undefined) return usage(c)
  const make = (source: string) => new RegExp(on.has('w') ? `\\b(?:${source})\\b` : source, on.has('i') ? 'gi' : 'g')
  let re: RegExp
  try {
    re = make(on.has('F') ? literal(pattern) : pattern)
  } catch {
    re = make(literal(pattern))
  }
  // without a file, look through everything from here down
  const deep = on.has('r') || on.has('R') || (!rest.length && c.stdin === null)
  const texts: { name: string; text: string }[] = []
  if (!rest.length && !deep) texts.push(...inputs(c, []))
  else
    for (const name of names(c, rest.length ? rest : ['.'])) {
      const f = at(c.sh.cwd, name)
      if (!f || !f.entry.items || !deep) texts.push(...inputs(c, [name]))
      else for (const [path, e] of walk(name, f.entry)) if (e.text !== undefined) texts.push({ name: path.replace(/^\.\//, ''), text: e.text })
    }

  let hits = 0
  for (const { name, text } of texts) {
    const title = (deep || texts.length > 1 || on.has('H')) && !on.has('h') ? `${c.tty ? paint('35', name) : name}:` : ''
    const found = rows(text).flatMap((row, i): [string, number][] => (row.search(re) >= 0 !== on.has('v') ? [[row, i + 1]] : []))
    hits += found.length
    if (on.has('l')) c.write(found.length ? name + '\n' : '')
    else if (on.has('c')) c.write(`${title}${found.length}\n`)
    else
      for (const [row, n] of found) {
        const lead = title + (on.has('n') ? `${n}:` : '')
        const mark = (m: string) => (c.tty && m && !on.has('v') ? paint(HIT, m) : m)
        if (on.has('o')) for (const m of row.match(re) ?? []) c.write(`${lead}${mark(m)}\n`)
        else c.write(`${lead}${on.has('v') ? row : row.replace(re, mark)}\n`)
      }
  }
  if (!hits) c.code = 1
}

function find(c: Ctx) {
  const args = [...c.args]
  const starts: string[] = []
  while (args.length && !args[0].startsWith('-')) starts.push(args.shift()!)
  const tests: ((e: Entry) => boolean)[] = []
  while (args.length) {
    const key = args.shift()!
    const value = args.shift()
    if (value === undefined) return c.fail(`find: ${key}: requires additional arguments`)
    if (key === '-name' || key === '-iname') {
      const re = wild(value)
      tests.push((e) => re.test(e.name))
    } else if (key === '-type' && 'fd'.includes(value)) tests.push((e) => Boolean(e.items) === (value === 'd'))
    else return c.fail(`find: ${key}: unknown primary or operator`)
  }
  for (const name of names(c, starts.length ? starts : ['.'])) {
    const f = at(c.sh.cwd, name)
    if (!f) c.fail(`find: ${name}: No such file or directory`)
    else for (const [path, e] of walk(name, f.entry)) if (tests.every((t) => t(e))) c.write(path + '\n')
  }
}

/** Turns "*.txt" into a pattern. */
export const wild = (glob: string) => {
  const source = glob.replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')
  try {
    return new RegExp(`^${source}$`, 'i')
  } catch {
    return new RegExp(`^${literal(glob)}$`, 'i')
  }
}

/** head and tail take "-n 5" and "-5". */
function ends(c: Ctx, cut: (all: string[], n: number) => string[]) {
  const args = [...c.args]
  let n = 10
  if (/^-(n?)\d+$/.test(args[0] ?? '')) n = Number(args.shift()!.replace(/\D/g, ''))
  else if (args[0] === '-n' && /^\d+$/.test(args[1] ?? '')) n = Number(args.splice(0, 2)[1])
  const texts = inputs(c, args)
  texts.forEach(({ name, text }, i) => {
    if (texts.length > 1) c.write(`${i ? '\n' : ''}==> ${name} <==\n`)
    c.write(cut(rows(text), n).map((r) => r + '\n').join(''))
  })
}

function wc(c: Ctx) {
  const [on, rest] = flags(c, 'clmw')
  const count = (t: string) => [t.split('\n').length - 1, t.split(/\s+/).filter(Boolean).length, new TextEncoder().encode(t).length]
  const keep = ['l', 'w', on.has('m') ? 'm' : 'c'].map((k) => !on.size || on.has(k))
  const show = (n: number[], name: string) => c.write(n.filter((_, i) => keep[i]).map((v) => String(v).padStart(8)).join('') + (name && ` ${name}`) + '\n')
  const texts = inputs(c, rest)
  for (const { name, text } of texts) show(count(text), name)
  if (texts.length > 1) show(texts.map((t) => count(t.text)).reduce((a, b) => a.map((v, i) => v + b[i])), 'total')
}

function sort(c: Ctx) {
  const [on, rest] = flags(c, 'fnru')
  const key = (s: string) => (on.has('f') ? s.toLowerCase() : s)
  const order = (a: string, b: string) => (on.has('n') ? parseFloat(a) - parseFloat(b) || 0 : 0) || (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0)
  let all = inputs(c, rest).flatMap((t) => rows(t.text)).sort(order)
  if (on.has('u')) all = all.filter((r, i) => !i || key(r) !== key(all[i - 1]))
  if (on.has('r')) all.reverse()
  c.write(all.map((r) => r + '\n').join(''))
}

function uniq(c: Ctx) {
  const [on, rest] = flags(c, 'cdu')
  const runs: [string, number][] = []
  for (const r of inputs(c, rest).flatMap((t) => rows(t.text))) {
    if (runs.at(-1)?.[0] === r) runs.at(-1)![1]++
    else runs.push([r, 1])
  }
  for (const [r, n] of runs) if (!(on.has('d') && n < 2) && !(on.has('u') && n > 1)) c.write(`${on.has('c') ? String(n).padStart(4) + ' ' : ''}${r}\n`)
}

function tree(c: Ctx) {
  const [on, rest] = flags(c, 'ad')
  const count = [0, 0]
  const branch = (e: Entry, lead: string) => {
    const inside = visible(e, on.has('a')).filter((k) => k.items || !on.has('d'))
    inside.forEach((k, i) => {
      const last = i === inside.length - 1
      count[k.items ? 0 : 1]++
      c.write(`${lead}${last ? '└── ' : '├── '}${say(k, c.tty)}\n`)
      if (k.items) branch(k, lead + (last ? '    ' : '│   '))
    })
  }
  for (const name of names(c, rest.length ? rest : ['.'])) {
    const f = at(c.sh.cwd, name)
    if (!f?.entry.items) {
      c.fail(`${name}  [error opening dir]`)
      continue
    }
    c.write(say({ ...f.entry, name }, c.tty) + '\n')
    branch(f.entry, '')
  }
  const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`
  c.write(`\n${many(count[0], 'directory', 'directories')}${on.has('d') ? '' : `, ${many(count[1], 'file', 'files')}`}\n`)
}

function date(c: Ctx) {
  const d = c.now
  const ask = c.args.find((a) => a.startsWith('+'))
  if (!ask) return c.write(`${stamp(d)} ${zone(d)} ${d.getFullYear()}\n`)
  const parts: Record<string, string> = {
    Y: String(d.getFullYear()), m: two(d.getMonth() + 1), d: two(d.getDate()), H: two(d.getHours()), M: two(d.getMinutes()), S: two(d.getSeconds()),
    y: two(d.getFullYear() % 100), I: two(d.getHours() % 12 || 12), p: d.getHours() < 12 ? 'AM' : 'PM', Z: zone(d), T: clock(d), s: String(Math.floor(+d / 1000)),
    A: part(d, { weekday: 'long' }), a: part(d, { weekday: 'short' }), B: part(d, { month: 'long' }), b: part(d, { month: 'short' }), '%': '%',
    F: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`,
  }
  c.write(ask.slice(1).replace(/%(.)/g, (all, k) => parts[k] ?? all) + '\n')
}

function cal(c: Ctx) {
  const d = c.now
  const title = `${part(d, { month: 'long' })} ${d.getFullYear()}`
  const lead = new Date(d.getFullYear(), d.getMonth(), 1).getDay()
  const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  const cells = [...Array<string>(lead).fill('  '), ...Array.from({ length: days }, (_, i) => (i + 1 === d.getDate() && c.tty ? paint('7', String(i + 1).padStart(2)) : String(i + 1).padStart(2)))]
  c.write(`${' '.repeat((20 - title.length) >> 1)}${title}\nSu Mo Tu We Th Fr Sa\n`)
  for (let i = 0; i < cells.length; i += 7) c.write(cells.slice(i, i + 7).join(' ') + '\n')
}

function man(c: Ctx) {
  const name = c.args.at(-1)?.toLowerCase()
  if (!name) return c.fail('What manual page do you want?\nFor example, try: man ls')
  const page = own(COMMANDS, name)
  if (!page) return c.fail(`No manual entry for ${name}`)
  const head = `${name.toUpperCase()}(1)`
  const b = (s: string) => (c.tty ? paint('1', s) : s)
  c.write(`${head}${'General Commands Manual'.padStart(38 - head.length + 12).padEnd(64 - head.length * 2)}${head}\n\n${b('NAME')}\n     ${name} - ${page.about}\n\n${b('SYNOPSIS')}\n     ${page.use}\n`)
}

function which(c: Ctx) {
  if (!c.args.length) return usage(c)
  for (const n of c.args) {
    const cmd = own(COMMANDS, n)
    const other = own(ALIASES, n)
    if (!cmd && !other) c.code = 1
    c.write(other ? `${n}: aliased to ${other.join(' ')}\n` : !cmd ? `${n} not found\n` : cmd.bin ? `${cmd.bin}/${n}\n` : `${n}: shell built-in command\n`)
  }
}

const HELP: [string, string][] = [
  ['Backend', 'my skills in one area, and where I used them'],
  ['Kafka', 'the same for one skill'],
  ['RAG Engine', 'all about one project'],
  ['ls', 'list what is in this folder'],
  ['cd Projects', 'go into a folder, "cd .." goes back'],
  ['cat "About Me.txt"', 'show what is in a file'],
  ['open Resume.pdf', 'open a file, a folder, a link or an app'],
  ['tree', 'show every folder and file'],
  ['grep -i kafka', 'find a word in all my files'],
  ['ask why should I hire you?', 'ask my AI, right here'],
  ['say hello', 'read some text out loud'],
  ['clear', 'empty the screen'],
  ['exit', 'close this window'],
]
const help = (c: Ctx) => {
  if (c.args.length) return man(c)
  const b = (s: string) => (c.tty ? paint('1', s) : s)
  if (c.tty && c.cols < 60) {
    // a phone has no room for two columns, and no Tab key
    c.write(HELP.map(([use, about]) => `${b(use)}\n  ${about}\n`).join(''))
    return c.write('\nAlso here: find, head, tail, wc, sort, uniq, pwd, echo, date, cal, whoami, history, which and man.\n')
  }
  c.write(HELP.map(([use, about]) => `${b(use.padEnd(29))}${about}\n`).join(''))
  c.write('\nAlso here: find, head, tail, wc, sort, uniq, pwd, echo, date, cal, whoami,\nhistory, which and man. Pipes, &&, quotes and * work too.\nTab finishes a name, and the up arrow brings back earlier commands.\n')
}

/** This disk can be read but not changed, and says so the way macOS does. */
const locked: Command['run'] = (c) => {
  const files = c.args.filter((a) => !a.startsWith('-'))
  if (!files.length) return usage(c)
  if (c.name === 'rm' && files.some((f) => /^\/+$/.test(f))) return c.fail('rm: "/" may not be removed')
  const target = ['mv', 'cp', 'chmod'].includes(c.name) ? files.slice(-1) : names(c, files)
  for (const f of target) {
    const needs = !['touch', 'mkdir', 'mv', 'cp'].includes(c.name)
    c.fail(`${c.name}: ${f}: ${needs && !at(c.sh.cwd, f) ? 'No such file or directory' : 'Read-only file system'}`)
  }
}

const BIN = '/bin'
const USR = '/usr/bin'
export const COMMANDS: Record<string, Command> = {
  help: { use: 'help [command]', about: 'show what you can type here', run: help },
  ls: { use: 'ls [-1AFRadhlpr] [file ...]', about: 'list the files in a folder', bin: BIN, run: ls },
  cd: { use: 'cd [folder | .. | -]', about: 'go to another folder', run: cd },
  cat: {
    use: 'cat [-n] [file ...]',
    about: 'show what is in a file',
    bin: BIN,
    run: (c) => {
      const [on, rest] = flags(c, 'n')
      const text = inputs(c, rest).map((t) => t.text).join('')
      c.write(on.has('n') ? rows(text).map((r, i) => `${String(i + 1).padStart(6)}  ${r}\n`).join('') : text)
    },
  },
  open: { use: 'open [-a app] [file | folder | link ...]', about: 'open something in its own window', bin: USR, run: open },
  ask: {
    use: 'ask question',
    about: "ask Harsh's AI a question",
    bin: '/usr/local/bin',
    run: (c) => (c.args.length ? c.act({ ask: c.args.join(' ') }) : usage(c)),
  },
  say: {
    use: 'say text',
    about: 'read text out loud',
    bin: USR,
    run: (c) => {
      const text = c.args.join(' ') || c.stdin
      return text ? c.act({ say: text }) : usage(c)
    },
  },
  tree: { use: 'tree [-ad] [folder ...]', about: 'show folders and files as a tree', bin: '/usr/local/bin', run: tree },
  find: { use: 'find [folder ...] [-name pattern] [-type f|d]', about: 'find files by name', bin: USR, run: find },
  grep: { use: 'grep [-Fchilnorvw] pattern [file ...]', about: 'find lines that contain some text', bin: USR, run: grep },
  head: { use: 'head [-n count] [file ...]', about: 'show the first lines of a file', bin: USR, run: (c) => ends(c, (all, n) => all.slice(0, n)) },
  tail: { use: 'tail [-n count] [file ...]', about: 'show the last lines of a file', bin: USR, run: (c) => ends(c, (all, n) => (n ? all.slice(-n) : [])) },
  wc: { use: 'wc [-clmw] [file ...]', about: 'count lines, words and bytes', bin: USR, run: wc },
  sort: { use: 'sort [-fnru] [file ...]', about: 'sort lines', bin: USR, run: sort },
  uniq: { use: 'uniq [-cdu] [file]', about: 'leave out repeated lines', bin: USR, run: uniq },
  pwd: { use: 'pwd', about: 'show the folder you are in', run: (c) => c.write(c.sh.cwd + '\n') },
  echo: {
    use: 'echo [-n] [text ...]',
    about: 'print text',
    run: (c) => {
      const bare = c.args[0] === '-n'
      const text = c.args.slice(bare ? 1 : 0).join(' ')
      c.write(text.replace(/\\(n|t|e|033|x1b)/g, (_, k) => (k === 'n' ? '\n' : k === 't' ? '\t' : '\x1b')) + (bare ? '' : '\n'))
    },
  },
  date: { use: 'date [+format]', about: 'show the date and time', bin: BIN, run: date },
  cal: { use: 'cal', about: 'show this month', bin: USR, run: cal },
  whoami: { use: 'whoami', about: 'show who is signed in', bin: USR, run: (c) => c.write(USER + '\n') },
  history: { use: 'history', about: 'show earlier commands', run: (c) => c.write(c.sh.history.map((h, i) => `${String(i + 1).padStart(5)}  ${h}\n`).join('')) },
  which: { use: 'which command ...', about: 'show where a command is', run: which },
  man: { use: 'man command', about: 'show how a command is used', bin: USR, run: man },
  clear: { use: 'clear', about: 'empty the screen', bin: USR, run: (c) => c.clear() },
  exit: { use: 'exit', about: 'close this window', run: (c) => c.act({ exit: true }) },
  alias: { use: 'alias', about: 'show the shortcuts', run: (c) => c.write(Object.entries(ALIASES).map(([k, v]) => `${k}='${v.join(' ')}'\n`).join('')) },
  hostname: { use: 'hostname', about: 'show the name of this computer', bin: BIN, run: (c) => c.write('portfolio\n') },
  true: { use: 'true', about: 'do nothing, and succeed', run: () => {} },
  false: { use: 'false', about: 'do nothing, and fail', run: (c) => void (c.code = 1) },
  sudo: {
    use: 'sudo command',
    about: 'run a command as the administrator',
    bin: USR,
    run: (c) => (c.args.length ? c.fail(`${USER} is not in the sudoers file.`) : usage(c)),
  },
  touch: { use: 'touch file ...', about: 'make an empty file', bin: USR, run: locked },
  mkdir: { use: 'mkdir folder ...', about: 'make a folder', bin: BIN, run: locked },
  rm: { use: 'rm [-rf] file ...', about: 'remove files', bin: BIN, run: locked },
  rmdir: { use: 'rmdir folder ...', about: 'remove empty folders', bin: BIN, run: locked },
  mv: { use: 'mv file ... target', about: 'move or rename files', bin: BIN, run: locked },
  cp: { use: 'cp file ... target', about: 'copy files', bin: BIN, run: locked },
  chmod: { use: 'chmod mode file ...', about: 'change who may use a file', bin: BIN, run: locked },
}

export const ALIASES: Record<string, string[]> = { ll: ['ls', '-l'], la: ['ls', '-a'], less: ['cat'], more: ['cat'], logout: ['exit'] }

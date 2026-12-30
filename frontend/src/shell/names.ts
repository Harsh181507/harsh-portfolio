// Names that work on their own, without a command in front: "Backend", "Kafka", "RAG Engine".
import { items, LINKS, STACK } from '../lib/files'
import { appNamed, COMMANDS, paint, walk, type Ctx } from './commands'
import { at, HOME, short, table, type Found } from './tree'

/** Everything written in the tech stack, for the Tab key. */
export const NAMES = STACK.flatMap(([area, list]) => [area, ...list.split(', ')])

const AREAS = items.filter((i) => i.folder === 'skills')
/** Other names for the same thing. */
const ALSO: [string, string][] = [
  ['Dev Tools', 'Cloud & DevOps'],
  ['About', 'About Me'],
  ['JS', 'JavaScript'],
  ['TS', 'TypeScript'],
  ['CPP', 'C++'],
  ['Postgres', 'PostgreSQL'],
  ['K8s', 'Kubernetes'],
]

/** Capitals, punctuation and a plural s don't matter, so "Languages" is the same as "language". */
const words = (s: string) =>
  (s.toLowerCase().match(/[\p{L}\d+#]+/gu) ?? []).filter((w) => w !== 'and').map((w) => (w.length > 3 ? w.replace(/s$/, '') : w))
const same = (a: string, b: string) => words(a).join('') === words(b).join('')
/** "AI & Search" also goes by "AI". */
const is = (name: string, typed: string) => [name, ...name.split('&')].some((n) => same(n, typed))
const mentions = (name: string, typed: string) => ` ${words(name).join(' ')} `.includes(` ${words(typed).join(' ')} `)

/** Answers a name that was typed on its own. Returns false when nothing here is called that. */
export function reply(c: Ctx, typed: string): boolean {
  const exact = at(c.sh.cwd, typed)
  if (exact) return show(c, exact, !/\/|^\.+$/.test(typed))
  // "git --version" and "code ." mean the real programs
  if (!words(typed).length || typed.split(' ').some((w) => /^-|^[^\p{L}\d&]+$/u.test(w))) return false
  const name = ALSO.find(([other]) => same(other, typed))?.[1] ?? typed

  const area = AREAS.find((i) => is(i.title, name))
  if (area) return skills(c, area.rows)

  const label = (path: string) => path.split('/').pop()!.replace(/(?<=.)\.\w+$/, '')
  const files = [...walk(HOME, at('/', HOME)!.entry)].slice(1).map(([path]) => path)
  const called = files.filter((p) => is(label(p), name))
  const near = called.find((p) => p.slice(0, p.lastIndexOf('/')) === c.sh.cwd) ?? (called.length === 1 ? called[0] : undefined)
  if (near) return show(c, at('/', near)!, true)

  const all = AREAS.flatMap((i) => i.rows)
  const skill = all.filter(([s]) => is(s, name))
  if (skill.length) return skills(c, skill)
  const link = LINKS.find((l) => same(l.label, name))
  if (link) return c.write(`${link.href!.replace('mailto:', '')}\n`), true
  const app = appNamed(typed)
  if (app) return c.act({ open: { app } }), true

  // a part of a name is enough too: "kafka", "spring", "tradify"
  const some = all.filter(([s]) => mentions(s, name))
  if (some.length) return skills(c, some)
  const close = called.length ? called : files.filter((p) => mentions(label(p), name))
  if (close.length === 1) return show(c, at('/', close[0])!, true)
  c.write(close.map((p) => short(p).slice(2) + '\n').join(''))
  return close.length > 0
}

function skills(c: Ctx, rows: [string, string][]): true {
  if (!c.tty) return c.write(table(rows) + '\n'), true
  // on the screen, a long list goes on below, inside its own column and after a comma
  const lead = Math.max(...rows.map(([s]) => s.length)) + 3
  const fold = (used: string) =>
    used.split(/(?<=,) /).reduce<string[]>((lines, name) => {
      const longer = `${lines.at(-1)} ${name}`
      return lines.length && longer.length <= c.cols - lead ? [...lines.slice(0, -1), longer] : [...lines, name]
    }, [])
  const lines = rows.map(([s, used]) => s.padEnd(lead) + fold(used).join('\n' + ' '.repeat(lead)))
  c.write([paint('2', 'SKILL'.padEnd(lead) + 'USED IN'), ...lines].join('\n') + '\n')
  return true
}

/** Shows a file, or goes to a folder. A name also shows what is in the folder, a path like ".." does not. */
function show(c: Ctx, { path, entry }: Found, named: boolean): true {
  const run = (command: string, ...args: string[]) => {
    c.name = command
    c.args = args
    COMMANDS[command].run(c)
  }
  if (entry.items && !('app' in entry.target)) {
    run('cd', path)
    if (named) entry.items.some((e) => e.name === 'README.md') ? run('cat', 'README.md') : run('ls')
  } else run('place' in entry.target ? 'cat' : 'open', path)
  return true
}

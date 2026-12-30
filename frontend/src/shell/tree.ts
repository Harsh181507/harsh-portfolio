import { items, type FolderId, type Item, type Place } from '../lib/files'
import { profile, RESUME } from '../lib/profile'
import type { AppId } from '../lib/windows'
import { diagram, type Diagram } from '../ui/diagrams'

/** What opening something does on this desktop. */
export type Target = { place: Place; pick?: string } | { href: string } | { picture: string } | { app: AppId }
/** Folders have `items`. Files have `text`, unless they are a PDF. */
export type Entry = { name: string; items?: Entry[]; text?: string; size: number; target: Target }
export type Found = { path: string; entry: Entry }

export const USER = profile.short_name.toLowerCase()
export const HOME = `/Users/${USER}`

const file = (name: string, text: string, target: Target): Entry => ({ name, text, size: new TextEncoder().encode(text).length, target })
const folder = (name: string, inside: Entry[], target: Target = { place: 'home' }): Entry => ({
  name,
  items: inside.sort((a, b) => (a.name < b.name ? -1 : 1)),
  size: 64 + 32 * inside.length,
  target,
})

/* ---------- what is written in the files ---------- */

const parts = (...all: (string | false | undefined)[]) => all.filter(Boolean).join('\n\n') + '\n'
export const table = (rows: [string, string][]) => {
  const width = Math.max(...rows.map(([k]) => k.length)) + 3
  return rows.map(([k, v]) => k.padEnd(width) + v).join('\n')
}
const list = (points: string[]) => points.map((p) => `- ${p}`).join('\n')

const plain = (i: Item) =>
  parts(
    i.id !== 'stack' && `${i.title}\n${i.line}`,
    i.text,
    list(i.points),
    i.rows.length > 0 && table(i.rows),
    i.chips.length > 0 && `${i.folder === 'education' ? 'Coursework' : 'Worked with'}: ${i.chips.join(', ')}`,
    i.id === 'about' && table(i.actions.flatMap((a) => (a.href && a.href !== RESUME ? [[a.label, a.href.replace('mailto:', '')]] : []))),
  )

const readme = (i: Item, code: string) =>
  parts(`# ${i.title}`, i.line, i.text, '## Highlights', list(i.points), '## Built with', i.chips.join(', '), '## Code', code)

/** The system design as Mermaid, the text format GitHub draws. */
const mermaid = (d: Diagram) =>
  parts(
    [
      'flowchart LR',
      ...d.nodes.map((n) => `  ${n.id}["${n.t}${n.s ? `: ${n.s}` : ''}"]`),
      ...d.edges.map((e) => `  ${e.a} ${e.dash ? '-.->' : '-->'}${e.label ? `|${e.label}|` : ''} ${e.b}`),
    ].join('\n'),
  )

/** The file macOS makes when a link is dragged to the desktop. */
const webloc = (url: string) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>URL</key>
\t<string>${url}</string>
</dict>
</plist>
`

const ZSHRC = `# Shortcuts that work in this Terminal
alias ll='ls -l'
alias la='ls -a'

# A folder's name alone is enough to go there
setopt AUTO_CD
`

/* ---------- the disk ---------- */

function entry(i: Item): Entry {
  const target: Target = { place: i.folder, pick: i.id }
  if (i.opens) return folder(i.name, items.filter((k) => k.folder === (i.opens as FolderId)).map(entry), { place: i.opens })
  if (i.look === 'pdf') return { name: i.name, size: __RESUME_SIZE__, target: { href: RESUME } }
  if (i.look !== 'folder') return file(i.name, plain(i), target)
  const code = i.actions.find((a) => a.href)!.href!
  const design = i.picture && diagram(i.picture)
  return folder(
    i.name,
    [
      file('README.md', readme(i, code), target),
      file('GitHub.webloc', webloc(code), { href: code }),
      ...(design ? [file('System Design.mmd', mermaid(design), { picture: design.id })] : []),
    ],
    target,
  )
}

export const APPS: Record<AppId, string> = { finder: 'Finder', browser: 'Browser', gallery: 'Gallery', contact: 'Contact', terminal: 'Terminal', ask: 'Ask Me' }

const home = folder(USER, [...items.filter((i) => i.folder === 'home').map(entry), file('.zshrc', ZSHRC, { place: 'home' })])
const ROOT = folder('', [
  folder('Applications', (Object.entries(APPS) as [AppId, string][]).map(([app, name]) => folder(`${name}.app`, [], { app }))),
  folder('Users', [home]),
])

/** Finds a file or folder. Like on a Mac, capital letters don't matter. */
export function at(cwd: string, path: string): Found | undefined {
  const trail = [ROOT]
  for (const part of (path.startsWith('/') ? path : `${cwd}/${path}`).split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') {
      if (trail.length > 1) trail.pop()
      continue
    }
    const next = trail.at(-1)!.items?.find((e) => e.name.toLowerCase() === part.toLowerCase())
    if (!next) return undefined
    trail.push(next)
  }
  return { path: trail.map((e) => e.name).join('/') || '/', entry: trail.at(-1)! }
}

export const visible = (e: Entry, all = false) => (e.items ?? []).filter((k) => all || !k.name.startsWith('.'))
export const short = (path: string) => path.replace(new RegExp(`^${HOME}(?=/|$)`), '~')

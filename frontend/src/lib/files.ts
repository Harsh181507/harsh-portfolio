import type { ReactNode, SVGProps } from 'react'
import * as I from '../ui/icons'
import { diagram } from '../ui/diagrams'
import { mailto, profile, repo, RESUME } from './profile'

export type Icon = (p: SVGProps<SVGSVGElement>) => ReactNode
export type FolderId = 'home' | 'experience' | 'projects' | 'skills' | 'education'
export type Tag = 'Backend' | 'Android' | 'AI'
/** Anywhere the Finder window can be: a folder, or everything with one tag. */
export type Place = FolderId | Tag

export const TAGS: Record<Tag, string> = { Backend: '#0a84ff', Android: '#32d74b', AI: '#bf5af2' }
export const TITLES: Record<Place, string> = {
  home: profile.short_name,
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education & Awards',
  Backend: 'Backend',
  Android: 'Android',
  AI: 'AI',
}

export type Action = { label: string; icon: Icon; href?: string; picture?: string; save?: boolean }
export type Item = {
  id: string
  /** File name, and what kind of file it is. */
  name: string
  kind: string
  folder: FolderId
  look: 'folder' | 'page' | 'text' | 'pdf'
  icon: Icon
  tags: Tag[]
  /** Set on folders: where they lead. */
  opens?: FolderId
  /** What the preview shows. */
  title: string
  line: string
  text?: string
  points: string[]
  rows: [string, string][]
  chips: string[]
  picture?: string
  actions: Action[]
}

type Draft = Pick<Item, 'id' | 'name' | 'kind' | 'folder' | 'look' | 'icon' | 'title' | 'line'> & Partial<Item>
const make = (d: Draft): Item => ({ tags: [], points: [], rows: [], chips: [], actions: [], ...d })

const { contact, education, experience, projects, awards } = profile
export const LINKS: Action[] = [
  { label: 'GitHub', icon: I.GitHub, href: contact.github },
  { label: 'LinkedIn', icon: I.LinkedIn, href: contact.linkedin },
  { label: 'LeetCode', icon: I.LeetCode, href: contact.leetcode },
  { label: 'Email', icon: I.Mail, href: mailto },
]
const design = (id: string): Action[] => (diagram(id) ? [{ label: 'System design', icon: I.Plan, picture: id }] : [])

const about = make({
  id: 'about',
  name: 'About Me.txt',
  kind: 'Plain text',
  folder: 'home',
  look: 'text',
  icon: I.Person,
  title: profile.name,
  line: profile.headline,
  text: profile.summary,
  rows: [
    ['Studying', `Final year, ${education[0].school.match(/\((.+)\)/)?.[1] ?? education[0].school}`],
    ['Based in', profile.location],
    ['Open to', profile.open_to],
  ],
  actions: [{ label: 'Resume', icon: I.Paper, href: RESUME }, ...LINKS],
})

const jobs = experience.map((x) =>
  make({
    id: x.id,
    name: x.company,
    kind: x.type,
    folder: 'experience',
    look: 'page',
    icon: x.type === 'Internship' ? I.Briefcase : I.People,
    tags: (x.stack as string[]).includes('Android SDK') ? ['Android'] : [],
    title: x.company,
    line: x.role,
    points: x.facts,
    rows: [...(x.period ? [['Dates', x.period] as [string, string]] : []), ['Place', x.location], ['Kind', x.type]],
    chips: x.stack,
    picture: diagram(x.id) ? x.id : undefined,
    actions: design(x.id),
  }),
)

const GLYPHS: Record<string, Icon> = { AI: I.SparkLine, Backend: I.Server, Android: I.Phone }
const work = projects.map((p) =>
  make({
    id: p.id,
    name: p.name,
    kind: `${p.area} project`,
    folder: 'projects',
    look: 'folder',
    icon: GLYPHS[p.area],
    tags: [p.area as Tag],
    title: p.name,
    line: p.full_name,
    text: p.summary,
    points: p.facts,
    rows: [['Kind', `${p.area} project`], ...(p.id === 'csi-events' ? [['Status', 'In use at CSI VIT-AP'] as [string, string]] : [])],
    chips: p.stack,
    picture: diagram(p.id) ? p.id : undefined,
    actions: [{ label: 'GitHub', icon: I.GitHub, href: repo(p) }, ...design(p.id)],
  }),
)

const usedIn = (skill: string) =>
  [
    ...experience.filter((x) => (x.stack as string[]).includes(skill)).map((x) => x.company),
    ...projects.filter((p) => p.stack.includes(skill)).map((p) => p.name),
  ].join(', ')

const SKILLS: Record<string, [Icon, Tag?]> = {
  Languages: [I.Code],
  Backend: [I.Server, 'Backend'],
  Android: [I.Phone, 'Android'],
  Databases: [I.Database],
  'AI & Search': [I.SparkLine, 'AI'],
  'Cloud & DevOps': [I.Cloud],
  Engineering: [I.Checks],
}
const skills = Object.entries(profile.skills).map(([group, list]) => {
  const [icon, tag] = SKILLS[group] ?? [I.Chip]
  return make({
    id: `skills-${group.toLowerCase().replace(/\W+/g, '-')}`,
    name: `${group}.txt`,
    kind: 'Plain text',
    folder: 'skills',
    look: 'text',
    icon,
    tags: tag ? [tag] : [],
    title: group,
    line: `${list.length} skills, and where I used them`,
    rows: list.map((s) => [s, usedIn(s) || 'On my resume']),
  })
})

const school = education.map((e) =>
  make({
    id: e.id,
    name: 'VIT-AP University',
    kind: 'Degree',
    folder: 'education',
    look: 'page',
    icon: I.Cap,
    title: 'VIT-AP University',
    line: e.degree,
    rows: [['CGPA', e.cgpa], ['Graduating', e.expected_graduation], ['Place', e.location]],
    chips: e.coursework,
  }),
)
const prizes = awards.map((a) =>
  make({
    id: a.id,
    name: 'Polyversity Hackathon',
    kind: 'Award',
    folder: 'education',
    look: 'page',
    icon: I.Trophy,
    title: a.title,
    line: 'Award',
    text: a.detail,
  }),
)

/** Short names, all of them on the resume (a test checks that). */
export const STACK: [string, string][] = [
  ['Language', 'Java, Kotlin, Python, C++, JS, TS, SQL'],
  ['Backend', 'Spring Boot, FastAPI, Kafka, gRPC, JWT'],
  ['Android', 'Jetpack Compose, MVVM, Hilt, Retrofit, Room'],
  ['Database', 'PostgreSQL, Redis, SQLite'],
  ['AI & Search', 'RAG, LLMs, Qdrant, BM25, Reranking'],
  ['Dev Tools', 'Git, Docker, AWS, Kubernetes, GitHub Actions'],
]

const files = [...jobs, ...work, ...skills, ...school, ...prizes]
const folder = (id: FolderId, icon: Icon) => {
  const names = files.filter((f) => f.folder === id).map((f) => f.name)
  return make({
    id: `folder-${id}`,
    name: TITLES[id],
    kind: 'Folder',
    folder: 'home',
    look: 'folder',
    icon,
    opens: id,
    title: TITLES[id],
    line: `Folder, ${names.length} items`,
    points: names,
  })
}

export const items: Item[] = [
  about,
  folder('experience', I.Briefcase),
  folder('projects', I.Code),
  folder('skills', I.Chip),
  folder('education', I.Cap),
  make({
    id: 'resume',
    name: 'Resume.pdf',
    kind: 'PDF document',
    folder: 'home',
    look: 'pdf',
    icon: I.Paper,
    title: 'Resume.pdf',
    line: 'PDF document',
    text: 'The full resume, ready to open or save.',
    actions: [
      { label: 'Open', icon: I.Out, href: RESUME },
      { label: 'Download', icon: I.Download, href: RESUME, save: true },
    ],
  }),
  ...files,
  make({
    id: 'stack',
    name: 'Tech Stack.txt',
    kind: 'Plain text',
    folder: 'home',
    look: 'text',
    icon: I.Chip,
    title: 'Tech Stack',
    line: 'The short version of my skills',
    rows: STACK,
  }),
]

export const inside = (place: Place) => items.filter((i) => i.folder === place || i.tags.includes(place as Tag))

const words = (i: Item) => [i.name, i.kind, i.title, i.line, i.text, ...i.points, ...i.chips, ...i.tags, ...i.rows.flat()].join(' ').toLowerCase()

/** Every file that mentions all the typed words. Matching names come first. */
export function find(query: string): Item[] {
  const parts = query.toLowerCase().split(/\s+/).filter(Boolean)
  const named = (i: Item) => (parts.some((p) => i.name.toLowerCase().includes(p)) ? 0 : 1)
  return items.filter((i) => !i.opens && parts.every((p) => words(i).includes(p))).sort((a, b) => named(a) - named(b))
}

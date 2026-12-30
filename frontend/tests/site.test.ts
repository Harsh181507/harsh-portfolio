import { describe, expect, it } from 'vitest'
import { address } from '../src/apps/Browser'
import { NUMBERS } from '../src/apps/Gallery'
import { asHistory, type Match, type Msg } from '../src/lib/chat'
import { find, inside, items, STACK, TAGS } from '../src/lib/files'
import { profile } from '../src/lib/profile'
import { phoneOf } from '../src/lib/screen'
import { looksLikeJob, pieces } from '../src/lib/text'
import { front, initial, reduce, type Action } from '../src/lib/windows'
import { diagram, diagrams } from '../src/ui/diagrams'

const run = (...actions: Action[]) => actions.reduce(reduce, initial)

describe('windows', () => {
  it('puts the last opened window in front', () => {
    const s = run({ type: 'open', id: 'finder' }, { type: 'open', id: 'ask' })
    expect(front(s)).toBe('ask')
    expect(front(reduce(s, { type: 'open', id: 'finder' }))).toBe('finder')
  })
  it('closes after its animation and forgets the window', () => {
    const closing = run({ type: 'open', id: 'ask' }, { type: 'close', id: 'ask' })
    expect(front(closing)).toBeUndefined()
    expect(reduce(closing, { type: 'done', id: 'ask' }).wins.ask).toBeUndefined()
  })
  it('keeps a minimised window and its size', () => {
    const s = run({ type: 'open', id: 'finder' }, { type: 'max', id: 'finder' }, { type: 'hide', id: 'finder' }, { type: 'done', id: 'finder' })
    expect(s.wins.finder?.phase).toBe('hidden')
    expect(reduce(s, { type: 'open', id: 'finder' }).wins.finder).toMatchObject({ phase: 'open', max: true })
  })
  it('ends an animation only once', () => {
    const s = run({ type: 'open', id: 'ask' })
    expect(reduce(s, { type: 'done', id: 'ask' })).toBe(s)
  })
  it('sends Finder to a file, and home again after it was closed', () => {
    const there = run({ type: 'open', id: 'finder', place: 'projects', pick: 'rag-engine' })
    expect(there.go).toMatchObject({ place: 'projects', pick: 'rag-engine' })
    expect(reduce(there, { type: 'open', id: 'finder' }).go).toBe(there.go)
    const closed = [{ type: 'close', id: 'finder' }, { type: 'done', id: 'finder' }, { type: 'open', id: 'finder' }] as Action[]
    expect(closed.reduce(reduce, there).go).toBeNull()
  })
})

describe('phones', () => {
  it('knows a phone, however it is held', () => {
    expect(phoneOf(360, 719, 360)).toBe('tall')
    expect(phoneOf(360, 400, 360)).toBe('tall') // with its keyboard open
    expect(phoneOf(800, 304, 360)).toBe('side')
  })
  it('leaves tablets and computers alone', () => {
    expect(phoneOf(768, 1024, 768)).toBeNull()
    expect(phoneOf(1280, 420, 720)).toBeNull() // a low window
  })
  it('goes back one thing at a time: the picture, then the window in front', () => {
    const two = run({ type: 'open', id: 'gallery' }, { type: 'open', id: 'finder' }, { type: 'picture', id: 'rag-engine' })
    const [one, none, home] = [1, 2, 3].map((n) => Array<Action>(n).fill({ type: 'back' }).reduce(reduce, two))
    expect([one.picture, front(one)]).toEqual([null, 'finder'])
    expect(front(none)).toBe('gallery')
    expect(front(home)).toBeUndefined()
    expect(reduce(home, { type: 'back' })).toBe(home)
  })
})

describe('files', () => {
  it('has every project and job from the profile, and nothing else in those folders', () => {
    expect(inside('projects').map((i) => i.id)).toEqual(profile.projects.map((p) => p.id))
    expect(inside('experience').map((i) => i.id)).toEqual(profile.experience.map((x) => x.id))
  })
  it('never repeats an id', () => expect(new Set(items.map((i) => i.id)).size).toBe(items.length))
  it('finds files by what they mention, best names first', () => {
    expect(find('kafka').map((i) => i.id)).toEqual(['patient-management', 'skills-backend', 'stack'])
    expect(find('backend')[0].id).toBe('skills-backend')
    expect(find('KAFKA grpc')).toHaveLength(3)
    expect(find('cobol')).toEqual([])
  })
  it('tags only with known tags', () => {
    for (const t of Object.keys(TAGS)) expect(inside(t as keyof typeof TAGS).length).toBeGreaterThan(0)
  })
  it('only links to safe addresses', () => {
    for (const a of items.flatMap((i) => i.actions)) expect(a.href ?? 'https://', a.label).toMatch(/^(https:\/\/|mailto:|\/Resume\.pdf$)/)
  })
  it('shows a diagram only where one exists', () => {
    for (const i of items) if (i.picture) expect(diagram(i.picture), i.id).toBeDefined()
  })
  it('links every number in the gallery to a real file', () => {
    for (const n of NUMBERS) expect(inside(n.place).map((i) => i.id), n.big).toContain(n.pick)
  })
  it('lists nothing in the tech stack window that is not on the resume', () => {
    const short: Record<string, string> = { JS: 'JavaScript', TS: 'TypeScript', Kafka: 'Apache Kafka', Qdrant: 'Vector Databases (Qdrant)' }
    const known = Object.values(profile.skills).flat()
    for (const s of STACK.flatMap(([, list]) => list.split(', '))) expect(known, s).toContain(short[s] ?? s)
  })
})

describe('diagrams', () => {
  const half = (n: { w?: number }) => (n.w ?? 172) / 2
  it.each(diagrams.map((d) => [d.title, d] as const))('%s is drawn cleanly', (_, d) => {
    const ids = d.nodes.map((n) => n.id)
    for (const e of d.edges) expect(ids).toEqual(expect.arrayContaining([e.a, e.b]))
    for (const n of d.nodes) {
      expect(n.x - half(n)).toBeGreaterThanOrEqual(20)
      expect(n.x + half(n)).toBeLessThanOrEqual(940)
      expect(n.y + 33).toBeLessThanOrEqual(580)
    }
    d.nodes.forEach((a, i) =>
      d.nodes.slice(i + 1).forEach((b) => {
        const apart = Math.abs(a.x - b.x) >= half(a) + half(b) + 12 || Math.abs(a.y - b.y) >= 66 + 12
        expect(apart, `${a.t} and ${b.t}`).toBe(true)
      }),
    )
  })
})

describe('chat text', () => {
  it('turns links and addresses into links, without the full stop', () => {
    expect(pieces('See https://github.com/Harsh181507. Or mail a.b@c.dev!')).toEqual([
      { text: 'See ' },
      { text: 'github.com/Harsh181507', href: 'https://github.com/Harsh181507' },
      { text: '. Or mail ' },
      { text: 'a.b@c.dev', href: 'mailto:a.b@c.dev' },
      { text: '!' },
    ])
  })
  it('never makes a link out of a script', () => expect(pieces('javascript:alert(1)')).toEqual([{ text: 'javascript:alert(1)' }]))
  it('knows a job post from a long question', () => {
    const job = `Backend intern. We are looking for someone to build REST APIs. Responsibilities: write Java and Spring Boot services, review code, fix bugs, write tests, talk to the product team, and keep our payment services running well every day. Requirements: Java, SQL, Docker, and good English.`
    expect(looksLikeJob(job)).toBe(true)
    expect(looksLikeJob('What are your responsibilities and requirements?')).toBe(false)
    expect(looksLikeJob('I have been reading your site for a while and I would really like to know more about how the search engine works, which parts you wrote yourself, why you picked those tools, and what you would change if you started again today with more time.')).toBe(false)
  })
  it('sends the last 12 messages, leaves out errors and describes match cards', () => {
    const match = { is_job: true, role: 'Backend Intern', score: 62, label: 'Partial match', interview: 'Worth a talk.', verdict: 'I fit.', strengths: ['One'], requirements: [{ name: 'Go', status: 'missing', source: 'none', note: '', optional: false }] } satisfies Match
    const messages: Msg[] = [
      ...Array.from({ length: 14 }, (_, i) => ({ id: i, role: 'user' as const, text: `q${i}` })),
      { id: 20, role: 'assistant', text: 'broken', failed: true },
      { id: 21, role: 'assistant', text: '', match },
    ]
    const sent = asHistory(messages)
    expect(sent).toHaveLength(12)
    expect(sent.at(-1)?.content).toContain('62%')
    expect(sent.at(-1)?.content).toContain('Not on my resume: Go')
    expect(sent.some((m) => m.content === 'broken')).toBe(false)
  })
})

describe('browser address bar', () => {
  it.each([
    ['github.com', 'https://github.com'],
    ['https://a.dev/x?y=1', 'https://a.dev/x?y=1'],
    ['spring boot', 'https://www.google.com/search?igu=1&q=spring%20boot'],
    ['google.com', 'https://www.google.com/webhp?igu=1'],
    ['javascript:alert(1)', 'https://www.google.com/search?igu=1&q=javascript%3Aalert(1)'],
  ])('%s', (typed, url) => expect(address(typed)).toBe(url))
  it('ignores an empty field', () => expect(address('  ')).toBeNull())
})

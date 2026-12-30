/** System design pictures, drawn from facts on the resume. Positions are centres on a 960 by 600 board. */
export type Node = { id: string; x: number; y: number; t: string; s?: string; w?: number; k?: 'data' | 'ai' | 'out' }
export type Edge = { a: string; b: string; label?: string; dash?: boolean; via?: 'right' }
export type Diagram = {
  id: string
  title: string
  sub: string
  area: 'Backend' | 'Android' | 'AI'
  bg: [string, string]
  /** The part shown on small tiles: x, y, width, height. */
  close: [number, number, number, number]
  nodes: Node[]
  edges: Edge[]
  group?: { x: number; y: number; w: number; h: number; label: string }
}

export const diagrams: Diagram[] = [
  {
    id: 'rag-engine',
    title: 'RAG Engine',
    sub: 'From question to answer in about 600 ms, down from 1200',
    area: 'AI',
    bg: ['#4a27cf', '#0a1c8c'],
    close: [468, 98, 430, 204],
    nodes: [
      { id: 'q', x: 122, y: 200, t: 'Question', s: 'from a visitor' },
      { id: 'i', x: 344, y: 200, t: 'Intent routing', s: 'picks the path' },
      { id: 'r', x: 566, y: 200, t: 'Query rewriting', s: 'runs in parallel', k: 'ai' },
      { id: 'v', x: 798, y: 150, t: 'Qdrant', s: 'vector search', k: 'data' },
      { id: 'b', x: 798, y: 250, t: 'BM25', s: 'keyword search', k: 'data' },
      { id: 'f', x: 798, y: 460, t: 'Rank fusion', s: 'merges both lists' },
      { id: 'x', x: 566, y: 460, t: 'Reranking', s: 'cross-encoder', k: 'ai' },
      { id: 'l', x: 344, y: 460, t: 'Llama 3.3 70B', s: 'writes the answer', k: 'ai' },
      { id: 'o', x: 122, y: 460, t: 'Answer', s: 'streamed live', k: 'out' },
      { id: 'c', x: 122, y: 330, t: 'Redis cache', s: 'kept for 1 hour', k: 'data' },
    ],
    edges: [
      { a: 'q', b: 'i' }, { a: 'i', b: 'r' }, { a: 'r', b: 'v' }, { a: 'r', b: 'b' }, { a: 'v', b: 'f', via: 'right' }, { a: 'b', b: 'f' },
      { a: 'f', b: 'x' }, { a: 'x', b: 'l' }, { a: 'l', b: 'o' }, { a: 'q', b: 'c', dash: true }, { a: 'c', b: 'o', dash: true },
    ],
  },
  {
    id: 'csi-events',
    title: 'CSI Events',
    sub: 'The event platform CSI VIT-AP uses today',
    area: 'Backend',
    bg: ['#0f766e', '#07335a'],
    close: [26, 172, 456, 252],
    group: { x: 274, y: 200, w: 652, h: 186, label: 'Docker, deployed on Render' },
    nodes: [
      { id: 'a', x: 122, y: 215, t: 'Android app', s: 'Kotlin, Compose' },
      { id: 'd', x: 122, y: 385, t: 'Dashboards', s: 'one for each role' },
      { id: 's', x: 384, y: 300, t: 'Spring Security', s: 'JWT, 4 roles' },
      { id: 'c', x: 600, y: 300, t: '13 controllers', s: '30+ endpoints' },
      { id: 'h', x: 816, y: 300, t: 'Hibernate', s: '10 JPA entities' },
      { id: 'p', x: 816, y: 485, t: 'PostgreSQL', s: 'events, teams, scores', k: 'data' },
    ],
    edges: [{ a: 'a', b: 's' }, { a: 'd', b: 's' }, { a: 's', b: 'c' }, { a: 'c', b: 'h' }, { a: 'h', b: 'p' }],
  },
  {
    id: 'patient-management',
    title: 'Patient Management',
    sub: '5 services that talk over gRPC and Kafka',
    area: 'Backend',
    bg: ['#1d4ed8', '#1e1b6b'],
    close: [472, 168, 446, 224],
    group: { x: 226, y: 128, w: 706, h: 440, label: 'AWS, written as code with CDK' },
    nodes: [
      { id: 'c', x: 114, y: 330, t: 'Client', s: 'REST', w: 130 },
      { id: 'g', x: 336, y: 330, t: 'API Gateway', s: 'checks the JWT' },
      { id: 'a', x: 566, y: 210, t: 'Auth', s: 'issues tokens' },
      { id: 'p', x: 566, y: 350, t: 'Patient', s: 'core records' },
      { id: 'd', x: 566, y: 495, t: 'RDS', s: 'database', k: 'data' },
      { id: 'b', x: 824, y: 210, t: 'Billing', s: 'answers right away' },
      { id: 'k', x: 824, y: 350, t: 'Kafka', s: 'event stream', k: 'data' },
      { id: 'n', x: 824, y: 495, t: 'Analytics', s: 'in real time', k: 'out' },
    ],
    edges: [
      { a: 'c', b: 'g' }, { a: 'g', b: 'a' }, { a: 'g', b: 'p' }, { a: 'p', b: 'b', label: 'gRPC' }, { a: 'p', b: 'k', label: 'events' },
      { a: 'k', b: 'n' }, { a: 'p', b: 'd' },
    ],
  },
  {
    id: 'fin-tradify',
    title: 'Fin Tradify apps',
    sub: '2 production apps on Google Play, 8 months as SDE intern',
    area: 'Android',
    bg: ['#b45309', '#7c1d3f'],
    close: [496, 158, 424, 262],
    nodes: [
      { id: 's', x: 126, y: 290, t: '12 screens', s: 'Jetpack Compose' },
      { id: 'v', x: 356, y: 290, t: 'ViewModels', s: 'MVVM, Flow' },
      { id: 'o', x: 590, y: 290, t: 'Offline first', s: 'fewer network calls' },
      { id: 'r', x: 826, y: 200, t: 'Room', s: 'on the phone', k: 'data' },
      { id: 'n', x: 826, y: 380, t: 'Retrofit', s: '18 endpoints', k: 'out' },
      { id: 'm', x: 356, y: 470, t: 'Crash tracking', s: 'Crashlytics, Sentry, LeakCanary', w: 270, k: 'ai' },
    ],
    edges: [{ a: 's', b: 'v' }, { a: 'v', b: 'o' }, { a: 'o', b: 'r' }, { a: 'o', b: 'n' }, { a: 'v', b: 'm', dash: true, label: 'about 15% fewer crashes' }],
  },
  {
    id: 'csi-events-app',
    title: 'CSI Events App',
    sub: 'Clean architecture, one layer at a time',
    area: 'Android',
    bg: ['#7c3aed', '#312e81'],
    close: [502, 250, 418, 268],
    group: { x: 28, y: 196, w: 904, h: 176, label: 'Hilt connects the layers' },
    nodes: [
      { id: 'u', x: 134, y: 292, t: 'Screens', s: 'Jetpack Compose' },
      { id: 'v', x: 364, y: 292, t: 'ViewModels', s: 'MVVM' },
      { id: 'd', x: 596, y: 292, t: 'Domain', s: 'the rules' },
      { id: 'r', x: 826, y: 292, t: 'Data', s: 'where it comes from' },
      { id: 'n', x: 826, y: 478, t: 'Retrofit + Gson', s: 'API calls', k: 'out' },
      { id: 'b', x: 560, y: 478, t: 'CSI Events API', s: 'Spring Boot', k: 'data' },
    ],
    edges: [{ a: 'u', b: 'v' }, { a: 'v', b: 'd' }, { a: 'd', b: 'r' }, { a: 'r', b: 'n' }, { a: 'n', b: 'b' }],
  },
]

export const diagram = (id: string) => diagrams.find((d) => d.id === id)

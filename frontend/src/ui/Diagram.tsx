import { useId } from 'react'
import type { Diagram as Spec, Edge, Node } from './diagrams'

const W = 172
const H = 66
const ACCENT = { data: '#0ea5e9', ai: '#a855f7', out: '#22c55e', none: '#f59e0b' }

type Pt = [number, number]

/** A smooth line from the edge of one box to the edge of the next, ending just before it. */
export function route(a: Node, b: Node, via?: Edge['via']): { d: string; mid: Pt } {
  const aw = (a.w ?? W) / 2
  const bw = (b.w ?? W) / 2
  const gap = 9
  if (via === 'right') {
    const from: Pt = [a.x + aw, a.y]
    const to: Pt = [b.x + bw + gap, b.y]
    const x = Math.max(from[0], to[0]) + 46
    return { d: `M${from}C${x},${a.y} ${x},${b.y} ${to}`, mid: [x, (a.y + b.y) / 2] }
  }
  const dx = b.x - a.x
  const dy = b.y - a.y
  if (Math.abs(dx) - aw - bw > 12) {
    const s = Math.sign(dx)
    const from: Pt = [a.x + s * aw, a.y]
    const to: Pt = [b.x - s * (bw + gap), b.y]
    const c = (to[0] - from[0]) / 2
    return { d: `M${from}C${from[0] + c},${from[1]} ${to[0] - c},${to[1]} ${to}`, mid: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] }
  }
  const s = Math.sign(dy)
  const from: Pt = [a.x, a.y + (s * H) / 2]
  const to: Pt = [b.x, b.y - s * (H / 2 + gap)]
  return { d: `M${from}L${to}`, mid: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] }
}

/** The area the boxes really use, with a little air around it. */
function bounds({ nodes, edges, group }: Spec): string {
  const x0 = Math.min(...nodes.map((n) => n.x - (n.w ?? W) / 2), group?.x ?? 960) - 14
  const x1 = Math.max(...nodes.map((n) => n.x + (n.w ?? W) / 2 + (edges.some((e) => e.via && e.a === n.id) ? 40 : 0)), group ? group.x + group.w : 0) + 14
  const y0 = Math.min(...nodes.map((n) => n.y - H / 2), group?.y ?? 600) - 14
  const y1 = Math.max(...nodes.map((n) => n.y + H / 2), group ? group.y + group.h : 0) + 14
  return `${x0} ${y0} ${x1 - x0} ${y1 - y0}`
}

/** `board` has a title and background. `whole` and `close` are bare, for tiles that bring their own. `cover` fills the tile. */
export function Diagram({ spec, view = 'board', cover, className }: { spec: Spec; view?: 'board' | 'whole' | 'close'; cover?: boolean; className?: string }) {
  const id = useId()
  const board = view === 'board'
  const at = Object.fromEntries(spec.nodes.map((n) => [n.id, n]))
  return (
    <svg
      viewBox={board ? '0 0 960 600' : view === 'whole' ? bounds(spec) : spec.close.join(' ')}
      preserveAspectRatio={cover ? 'xMidYMid slice' : undefined}
      role="img"
      aria-label={`${spec.title}: ${spec.sub}`}
      className={className}
      fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"
    >
      <defs>
        <linearGradient id={`${id}g`} x2="1" y2="1">
          <stop stopColor={spec.bg[0]} />
          <stop offset="1" stopColor={spec.bg[1]} />
        </linearGradient>
        <marker id={`${id}m`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M1 1l7 4-7 4z" fill="#fff" />
        </marker>
      </defs>
      {board && (
        <>
          <rect width="960" height="600" fill={`url(#${id}g)`} />
          <text x="36" y="62" fontSize="34" fontWeight="700" fill="#fff">{spec.title}</text>
          <text x="36" y="92" fontSize="18" fill="#fff" opacity=".82">{spec.sub}</text>
        </>
      )}
      {spec.group && (
        <g>
          <rect x={spec.group.x} y={spec.group.y} width={spec.group.w} height={spec.group.h} rx="18" fill="#fff" fillOpacity=".08" stroke="#fff" strokeOpacity=".55" strokeWidth="1.500" strokeDasharray="6 6" />
          <text x={spec.group.x + 18} y={spec.group.y + 28} fontSize="16" fontWeight="600" fill="#fff" opacity=".9">{spec.group.label}</text>
        </g>
      )}
      {spec.edges.map((e) => {
        const r = route(at[e.a], at[e.b], e.via)
        return <path key={e.a + e.b} d={r.d} fill="none" stroke="#fff" strokeWidth="2.600" strokeDasharray={e.dash ? '3 7' : undefined} strokeLinecap="round" markerEnd={`url(#${id}m)`} />
      })}
      {spec.nodes.map((n) => {
        const w = n.w ?? W
        return (
          <g key={n.id}>
            <rect x={n.x - w / 2} y={n.y - H / 2 + 5} width={w} height={H} rx="13" fill="#000" opacity=".22" />
            <rect x={n.x - w / 2} y={n.y - H / 2} width={w} height={H} rx="13" fill="#fff" />
            <rect x={n.x - w / 2 + 9} y={n.y - 17} width="5" height="34" rx="2.500" fill={ACCENT[n.k ?? 'none']} />
            <text x={n.x - w / 2 + 25} y={n.s ? n.y - 4 : n.y + 6} fontSize="18" fontWeight="700" fill="#14161f">{n.t}</text>
            {n.s && <text x={n.x - w / 2 + 25} y={n.y + 18} fontSize="14.500" fill="#4b5163">{n.s}</text>}
          </g>
        )
      })}
      {spec.edges.map((e) => {
        if (!e.label) return null
        const { mid } = route(at[e.a], at[e.b], e.via)
        const w = e.label.length * 8 + 20
        return (
          <g key={'l' + e.a + e.b}>
            <rect x={mid[0] - w / 2} y={mid[1] - 14} width={w} height="28" rx="14" fill="#10121b" />
            <text x={mid[0]} y={mid[1] + 5} fontSize="14.500" fontWeight="600" fill="#fff" textAnchor="middle">{e.label}</text>
          </g>
        )
      })}
    </svg>
  )
}

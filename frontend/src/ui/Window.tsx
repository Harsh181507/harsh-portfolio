import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { useWindows, type AppId } from '../lib/windows'
import { Cross, Dash, Squares } from './icons'

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** Follows the pointer until it is released. `onMove` gets the distance from the start. */
export function follow(e: PointerEvent, onMove: (dx: number, dy: number) => void, onEnd?: () => void) {
  const { clientX, clientY, pointerId } = e
  const move = (ev: globalThis.PointerEvent) => ev.pointerId === pointerId && onMove(ev.clientX - clientX, ev.clientY - clientY)
  const end = (ev: globalThis.PointerEvent) => {
    if (ev.pointerId !== pointerId) return
    removeEventListener('pointermove', move)
    removeEventListener('pointerup', end)
    removeEventListener('pointercancel', end)
    document.documentElement.classList.remove('dragging')
    onEnd?.()
  }
  addEventListener('pointermove', move)
  addEventListener('pointerup', end)
  addEventListener('pointercancel', end)
}

type Props = { id: AppId; label: string; w: number; h: string; className?: string; children: ReactNode }

export function Window(props: Props) {
  const win = useWindows().state.wins[props.id]
  return win ? <Frame {...props} /> : null
}

function Frame({ id, label, w, h, className = '', children }: Props) {
  const { state, dispatch } = useWindows()
  const win = state.wins[id]!
  const box = useRef<HTMLDivElement>(null)
  const at = useRef({ x: 0, y: 0 })

  // keyboard users land in the window they just opened, unless it focuses something itself
  useEffect(() => {
    const el = box.current
    if (win.phase === 'open' && el && !el.contains(document.activeElement)) el.focus({ preventScroll: true })
  }, [win.phase, win.z])

  const onPointerDown = (e: PointerEvent) => {
    if (win.z !== state.top) dispatch({ type: 'open', id })
    const target = e.target as Element
    if (e.button !== 0 || win.max || !target.closest('[data-bar]') || target.closest('button,input,a')) return
    const el = box.current!
    const r = el.getBoundingClientRect()
    const from = { ...at.current }
    document.documentElement.classList.add('dragging')
    follow(e, (dx, dy) => {
      // the title bar always stays reachable
      at.current = {
        x: from.x + clamp(dx, 90 - r.right, innerWidth - 90 - r.left),
        y: from.y + clamp(dy, 50 - r.top, innerHeight - 50 - r.top),
      }
      el.style.setProperty('--dx', `${at.current.x}px`)
      el.style.setProperty('--dy', `${at.current.y}px`)
    })
  }

  return (
    <section
      ref={box}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      data-phase={win.phase}
      data-max={win.max}
      onPointerDown={onPointerDown}
      onAnimationEnd={(e) => e.target === e.currentTarget && dispatch({ type: 'done', id })}
      className={`win flex flex-col overflow-hidden rounded-xl border border-white/10 font-win shadow-2xl outline-none ${className}`}
      style={{ '--w': `min(${w}px, 100vw - 16px)`, '--h': h, zIndex: win.z } as CSSProperties}
    >
      {children}
    </section>
  )
}

/** Title bar with the three round buttons. */
export function Bar({ id, h, className = '', children }: { id: AppId; h: number; className?: string; children?: ReactNode }) {
  return (
    <header data-bar className={`relative flex shrink-0 cursor-grab items-center border-b border-white/[0.07] bg-[#2a2a2c] px-4 ${className}`} style={{ height: h }}>
      <Lights id={id} />
      {children}
    </header>
  )
}

export function Lights({ id }: { id: AppId }) {
  const { dispatch } = useWindows()
  return (
    <TrafficLights
      onClose={() => dispatch({ type: 'close', id })}
      onHide={() => dispatch({ type: 'hide', id })}
      onMax={() => dispatch({ type: 'max', id })}
    />
  )
}

export function TrafficLights({ onClose, onHide = onClose, onMax }: { onClose: () => void; onHide?: () => void; onMax?: () => void }) {
  const b = "relative grid size-3 place-items-center rounded-full text-black/60 after:absolute after:-inset-x-[3.5px] after:-inset-y-2 after:content-['']"
  const g = 'size-2 opacity-0 group-hover:opacity-100'
  return (
    <div className="group relative z-10 flex gap-[7px]">
      <button type="button" aria-label="Close" title="Close" onClick={onClose} className={`${b} bg-[#FF5F57]`}>
        <Cross className={g} strokeWidth={4} />
      </button>
      <button type="button" aria-label="Minimise" title="Minimise" onClick={onHide} className={`${b} bg-[#FEBC2E]`}>
        <Dash className={g} strokeWidth={4} />
      </button>
      {onMax ? (
        <button type="button" aria-label="Full size" title="Full size" onClick={onMax} className={`${b} bg-[#28C840]`}>
          <Squares className={g} strokeWidth={3} />
        </button>
      ) : (
        <span className="size-3 rounded-full bg-[#28C840]" />
      )}
    </div>
  )
}

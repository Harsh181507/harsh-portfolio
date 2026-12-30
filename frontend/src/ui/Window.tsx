import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { usePhone } from '../lib/screen'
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

/**
 * A finger that quickly slides over a page counts as a throw, and the browser takes the next tap
 * for stopping it. So it never hears of a slide over things that move by themselves.
 */
export function still(el: Element | null | undefined) {
  const stop = (e: Event) => e.preventDefault()
  el?.addEventListener('touchmove', stop, { passive: false })
  return () => el?.removeEventListener('touchmove', stop)
}

type Props = { id: AppId; label: string; w: number; h: number; className?: string; children: ReactNode }

export function Window(props: Props) {
  const win = useWindows().state.wins[props.id]
  return win ? <Frame {...props} /> : null
}

function Frame({ id, label, w, h, className = '', children }: Props) {
  const { state, dispatch } = useWindows()
  const phone = usePhone()
  const win = state.wins[id]!
  const box = useRef<HTMLDivElement>(null)
  const at = useRef({ x: 0, y: 0 })

  // keyboard users land in the window they just opened, unless it focuses something itself
  useEffect(() => {
    const el = box.current
    if (win.phase === 'open' && el && !el.contains(document.activeElement)) el.focus({ preventScroll: true })
  }, [win.phase, win.z])

  useEffect(() => still(box.current?.querySelector('[data-bar]')), [])
  useEffect(() => {
    if (!phone) return
    // it may have been moved while the page was still wide
    at.current = { x: 0, y: 0 }
    for (const way of ['--dx', '--dy']) box.current!.style.removeProperty(way)
  }, [phone])

  /** A phone's window has nowhere to move, but pulling its title bar down puts it away. */
  const pull = (e: PointerEvent, el: HTMLElement) => {
    let down = 0
    const move = (y: number, transition: string) => {
      el.style.transition = transition
      el.style.setProperty('--dy', `${y}px`)
    }
    follow(e, (_, dy) => move((down = Math.max(0, dy)), 'none'), () => (down > 90 ? dispatch({ type: 'hide', id }) : move(0, 'translate 0.25s ease-out')))
  }

  const onPointerDown = (e: PointerEvent) => {
    if (win.z !== state.top) dispatch({ type: 'open', id })
    const target = e.target as Element
    if (e.button !== 0 || !target.closest('[data-bar]') || target.closest('button,input,a')) return
    const el = box.current!
    if (phone) return pull(e, el)
    if (win.max) return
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
      onAnimationEnd={(e) => {
        if (e.target !== e.currentTarget) return
        if (phone) e.currentTarget.style.removeProperty('--dy')
        dispatch({ type: 'done', id })
      }}
      className={`win flex flex-col overflow-hidden rounded-xl border border-white/10 font-win shadow-2xl outline-none ${className}`}
      style={{ '--w': `${w}px`, '--h': `${h}px`, zIndex: win.z } as CSSProperties}
    >
      {children}
    </section>
  )
}

/** The three round buttons of a window. They are bigger on a phone, and always show what they do. */
export function Lights({ id }: { id: AppId }) {
  const { dispatch } = useWindows()
  const b = "relative grid size-3 place-items-center rounded-full text-black/60 after:absolute after:-inset-x-[3.5px] after:-inset-y-2 after:content-[''] phone:size-[15px] phone:after:-inset-x-[5px] phone:after:-inset-y-3.5"
  const g = 'size-2 opacity-0 group-hover:opacity-100 phone:size-[9px] phone:opacity-100'
  return (
    <div className="group relative z-10 flex shrink-0 gap-[7px] phone:gap-2.5">
      <button type="button" aria-label="Close" title="Close" onClick={() => dispatch({ type: 'close', id })} className={`${b} bg-[#FF5F57]`}>
        <Cross className={g} strokeWidth={4} />
      </button>
      <button type="button" aria-label="Minimise" title="Minimise" onClick={() => dispatch({ type: 'hide', id })} className={`${b} bg-[#FEBC2E]`}>
        <Dash className={g} strokeWidth={4} />
      </button>
      <button type="button" aria-label="Full size" title="Full size" onClick={() => dispatch({ type: 'max', id })} className={`${b} bg-[#28C840]`}>
        <Squares className={g} strokeWidth={3} />
      </button>
    </div>
  )
}

import { useSyncExternalStore } from 'react'

/** A phone held upright, a phone held sideways, or null for tablets and computers. */
export type Phone = 'tall' | 'side' | null

/** `short` is the short side of the whole screen, so a phone stays a phone when it is turned. */
export function phoneOf(width: number, height: number, short: number): Phone {
  if (width >= 768 && short >= 600) return null
  return width >= 560 && height < 500 ? 'side' : 'tall'
}

let now: Phone = null
const tell = new Set<() => void>()

/** Writes what the screen is like on <html>, where index.css reads it. */
function look() {
  const root = document.documentElement
  const mark = (name: string, value: string | false | null) => (value ? root.setAttribute(name, value) : root.removeAttribute(name))
  const seen = window.visualViewport
  // Android makes the page smaller for its keyboard. An iPhone lays the keyboard over the page,
  // so there the desktop has to fit into the part above it
  const covered = seen !== null && root.clientHeight - seen.height * seen.scale > 120
  root.style.setProperty('--off', covered ? `${seen.offsetTop}px` : '0px')
  if (covered) root.style.setProperty('--full', `${seen.height}px`)
  else root.style.removeProperty('--full')

  const phone = phoneOf(innerWidth, root.clientHeight, Math.min(screen.width, screen.height))
  mark('data-phone', phone)
  const height = covered ? seen.height : root.clientHeight
  mark('data-short', phone && height < 500 && (height < 240 ? 'very' : 'yes'))
  if (phone === now) return
  now = phone
  for (const cb of tell) cb()
}

export function watchScreen() {
  look()
  addEventListener('resize', look)
  window.visualViewport?.addEventListener('resize', look)
  window.visualViewport?.addEventListener('scroll', look)
}

const watch = (cb: () => void) => {
  tell.add(cb)
  return () => void tell.delete(cb)
}
export const usePhone = () => useSyncExternalStore(watch, () => now)

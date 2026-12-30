import { useEffect, useRef } from 'react'

const depth = () => (history.state as { depth?: number } | null)?.depth ?? 0

/**
 * On a phone, going back should close what is in front instead of leaving the site.
 * So the browser's history is kept as deep as the number of things that are open.
 */
export function useBack(on: boolean, open: number, back: () => void) {
  const now = useRef({ open, back, leaving: false })
  const sync = () => {
    const { open, leaving } = now.current
    if (leaving) return
    for (let i = depth() + 1; i <= open; i++) history.pushState({ depth: i }, '')
    if (open === depth()) return
    now.current.leaving = true
    history.go(open - depth())
  }
  useEffect(() => {
    now.current = { ...now.current, open, back }
    if (on) sync()
  })
  useEffect(() => {
    if (!on) return
    const onPop = () => {
      if (now.current.leaving) {
        now.current.leaving = false
        sync() // something may have opened in the meantime
      } else if (depth() < now.current.open) now.current.back()
    }
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [on])
}

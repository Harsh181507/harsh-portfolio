import { createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from 'react'
import { useBack } from './back'
import type { Place } from './files'
import { usePhone } from './screen'

export type AppId = 'finder' | 'browser' | 'gallery' | 'contact' | 'terminal' | 'ask'
export type Win = { z: number; phase: 'open' | 'closing' | 'hiding' | 'hidden'; max: boolean }
export type State = {
  top: number
  wins: Partial<Record<AppId, Win>>
  /** Where the Finder window was asked to go. `n` makes the same request count twice. */
  go: { place: Place; pick?: string; n: number } | null
  /** Id of the picture shown large, if any. */
  picture: string | null
}
export type Action =
  | { type: 'open'; id: AppId; place?: Place; pick?: string }
  | { type: 'close' | 'hide' | 'max' | 'done'; id: AppId }
  | { type: 'picture'; id: string | null }
  /** Puts away whatever is in front, without losing it. */
  | { type: 'back' }

export const initial: State = { top: 0, wins: {}, go: null, picture: null }

export function reduce(s: State, a: Action): State {
  if (a.type === 'picture') return { ...s, picture: a.id }
  if (a.type === 'back') {
    const id = front(s)
    return s.picture ? { ...s, picture: null } : id ? reduce(s, { type: 'hide', id }) : s
  }
  const win = s.wins[a.id]
  const set = (w: Partial<Win>) => ({ ...s, wins: { ...s.wins, [a.id]: { ...win!, ...w } } })
  switch (a.type) {
    case 'open': {
      const top = s.top + 1
      const next: Win = { z: top, phase: 'open', max: win?.max ?? false }
      return {
        ...s,
        top,
        wins: { ...s.wins, [a.id]: next },
        // reopened from the dock, Finder starts at home again
        go: a.id !== 'finder' ? s.go : a.place ? { place: a.place, pick: a.pick, n: top } : win ? s.go : null,
      }
    }
    case 'close':
      return win ? set({ phase: 'closing' }) : s
    case 'hide':
      return win ? set({ phase: 'hiding' }) : s
    case 'max':
      return win ? set({ max: !win.max }) : s
    case 'done': {
      if (win?.phase === 'hiding') return set({ phase: 'hidden' })
      if (win?.phase !== 'closing') return s
      const { [a.id]: _, ...wins } = s.wins
      return { ...s, wins }
    }
  }
}

/** The window in front, or undefined when the desktop is clear. */
export function front(s: State): AppId | undefined {
  return (Object.entries(s.wins) as [AppId, Win][])
    .filter(([, w]) => w.phase === 'open')
    .sort((a, b) => b[1].z - a[1].z)[0]?.[0]
}

const Ctx = createContext<{ state: State; dispatch: Dispatch<Action> } | null>(null)

export function WindowsProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reduce, initial)
  const topId = front(state)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (state.picture) dispatch({ type: 'picture', id: null })
      else if (topId) dispatch({ type: 'close', id: topId })
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [state.picture, topId])
  const open = Object.values(state.wins).filter((w) => w.phase === 'open').length + (state.picture ? 1 : 0)
  useBack(usePhone() !== null, open, () => dispatch({ type: 'back' }))
  const value = useMemo(() => ({ state, dispatch }), [state])
  return <Ctx value={value}>{children}</Ctx>
}

export function useWindows() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useWindows needs WindowsProvider')
  return v
}

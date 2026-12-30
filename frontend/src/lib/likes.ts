import { useSyncExternalStore } from 'react'

const KEY = 'harsh-likes'
const listeners = new Set<() => void>()
let likes: string[] = load()

function load(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter((x) => typeof x === 'string') : []
  } catch {
    return [] // private windows may refuse storage
  }
}

/** Pictures the visitor marked with a heart. They are kept in their own browser. */
export function useLikes(): [string[], (id: string) => void] {
  const now = useSyncExternalStore((f) => {
    listeners.add(f)
    return () => listeners.delete(f)
  }, () => likes)
  return [now, toggle]
}

function toggle(id: string) {
  likes = likes.includes(id) ? likes.filter((x) => x !== id) : [...likes, id]
  try {
    localStorage.setItem(KEY, JSON.stringify(likes))
  } catch {
    // still works until the page is closed
  }
  listeners.forEach((f) => f())
}

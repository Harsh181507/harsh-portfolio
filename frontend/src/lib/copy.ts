import { useEffect, useState } from 'react'

/** Copies text and says "done" for a moment. */
export function useCopy(): [boolean, (text: string) => void] {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => setDone(false), 1500)
    return () => clearTimeout(t)
  }, [done])
  return [done, (text) => void navigator.clipboard.writeText(text).then(() => setDone(true), () => setDone(false))]
}

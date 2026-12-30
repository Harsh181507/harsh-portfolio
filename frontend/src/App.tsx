import { useEffect, useState, useSyncExternalStore } from 'react'
import { Desktop } from './apps/Desktop'
import { Viewer } from './apps/Gallery'
import { Mobile } from './apps/Mobile'
import { ChatProvider } from './lib/chat'
import { WindowsProvider } from './lib/windows'

const wide = matchMedia('(min-width: 768px)')
const watch = (cb: () => void) => {
  wide.addEventListener('change', cb)
  return () => wide.removeEventListener('change', cb)
}

/** Asks the server if it is awake. This also wakes it up before the first question. */
function useOnline() {
  const [online, setOnline] = useState<boolean | null>(null)
  useEffect(() => {
    const base = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
    fetch(`${base}/api/health`).then((r) => r.json()).then((h) => setOnline(Boolean(h.ai)), () => setOnline(false))
  }, [])
  return online
}

export function App() {
  const isWide = useSyncExternalStore(watch, () => wide.matches)
  const online = useOnline()
  return (
    <ChatProvider>
      <WindowsProvider>
        {isWide ? <Desktop online={online} /> : <Mobile />}
        <Viewer />
      </WindowsProvider>
    </ChatProvider>
  )
}

import { useEffect, useState } from 'react'
import { Desktop } from './apps/Desktop'
import { Viewer } from './apps/Gallery'
import { ChatProvider } from './lib/chat'
import { WindowsProvider } from './lib/windows'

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
  const online = useOnline()
  return (
    <ChatProvider>
      <WindowsProvider>
        <Desktop online={online} />
        <Viewer />
      </WindowsProvider>
    </ChatProvider>
  )
}

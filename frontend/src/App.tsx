import { useEffect, useState } from 'react'
import { Desktop } from './apps/Desktop'
import { Viewer } from './apps/Gallery'
import { ChatProvider } from './lib/chat'
import { WindowsProvider } from './lib/windows'

/** Asks the server if the AI can answer. This also starts the server before the first question. */
function useOnline() {
  const [online, setOnline] = useState<boolean | null>(null)
  useEffect(() => {
    fetch('/api/health').then((r) => r.json()).then((h) => setOnline(Boolean(h.ai)), () => setOnline(false))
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

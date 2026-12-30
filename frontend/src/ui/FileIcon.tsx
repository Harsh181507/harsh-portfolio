import type { Item } from '../lib/files'

/** A file the way macOS draws it: a blue folder with a pressed-in symbol, or a white page with a folded corner. */
export function FileIcon({ item, size }: { item: Pick<Item, 'look' | 'icon'>; size: number }) {
  const Glyph = item.icon
  if (item.look === 'pdf') return <img src="/icons/pdf.svg" alt="" draggable={false} style={{ height: size }} className="shrink-0" />
  if (item.look === 'folder')
    return (
      <span className="relative block shrink-0" style={{ width: size * 1.05, height: size }}>
        <img src="/icons/folder.svg" alt="" draggable={false} className="size-full object-contain" />
        {size > 24 && <Glyph className="absolute left-1/2 top-[57%] w-[36%] -translate-x-1/2 -translate-y-1/2 text-[#1c7fba] opacity-80 drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]" />}
      </span>
    )
  const text = item.look === 'text'
  return (
    <svg viewBox="0 0 52 64" height={size} width={(size * 52) / 64} aria-hidden className="shrink-0 drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]">
      <path d="M6 1h27l18 18v40a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4z" fill="#f6f7fa" />
      <path d="M33 1v14a4 4 0 0 0 4 4h14z" fill="#cfd4df" />
      {text ? (
        <>
          <path d="M9 14h16M9 20h18M9 26h34M9 32h34M9 38h27" stroke="#b9c0cd" strokeWidth="2" strokeLinecap="round" />
          <text x="26" y="56" textAnchor="middle" fontSize="11" fontWeight="700" letterSpacing=".5" fill="#8b93a5">TXT</text>
        </>
      ) : (
        <>
          <Glyph x="14" y="19" width="24" height="24" color="#1f6fd6" />
          <path d="M12 50h28M12 55h18" stroke="#c3c9d5" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

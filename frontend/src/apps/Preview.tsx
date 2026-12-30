import type { ReactNode } from 'react'
import { TAGS, type Action, type FolderId, type Item } from '../lib/files'
import { useWindows } from '../lib/windows'
import { Diagram } from '../ui/Diagram'
import { diagram } from '../ui/diagrams'
import { FileIcon } from '../ui/FileIcon'
import { Folder } from '../ui/icons'
import { Initials } from '../ui/Initials'

/** Everything about one file. The right side of the Finder window, and a sheet on phones. */
export function Preview({ item, big = false, onFolder }: { item: Item; big?: boolean; onFolder?: (id: FolderId) => void }) {
  const { dispatch } = useWindows()
  const spec = item.picture ? diagram(item.picture) : undefined
  const enlarge = (id: string) => dispatch({ type: 'picture', id })
  const list = item.folder === 'education' ? 'Coursework' : item.folder === 'experience' ? 'Worked with' : 'Built with'
  return (
    <div className={`flex min-h-0 flex-1 flex-col ${big ? 'text-[14px]' : 'text-[12px]'}`}>
      <div key={item.id} className="scroll fade flex-1 select-text px-4 pb-6 pt-4">
        {spec ? (
          <button
            type="button"
            onClick={() => enlarge(spec.id)}
            aria-label={`Show the ${spec.title} system design large`}
            className="group relative block w-full overflow-hidden rounded-lg border border-white/10"
            style={{ background: `linear-gradient(135deg, ${spec.bg[0]}, ${spec.bg[1]})` }}
          >
            <Diagram spec={spec} view="close" className="aspect-[16/9] w-full transition-transform duration-300 group-hover:scale-105" />
          </button>
        ) : (
          <div className="flex justify-center pb-1 pt-2">
            {item.id === 'about' ? <Initials className="size-[84px] text-[29px]" /> : <FileIcon item={item} size={88} />}
          </div>
        )}
        <h3 className="mt-3 text-[1.3em] font-semibold leading-[1.3] tracking-[-0.01em] text-white/95">{item.title}</h3>
        <p className="mt-0.5 leading-[1.45] text-white/60">{item.line}</p>
        {item.text && <p className="mt-2.5 leading-[1.6] text-white/80">{item.text}</p>}
        {item.points.length > 0 && (
          <Part title={item.opens ? 'Inside' : 'Highlights'}>
            <ul className="grid gap-1.5 leading-[1.5] text-white/80">
              {item.points.map((p) => <li key={p} className="flex gap-1.5"><span aria-hidden className="text-white/35">•</span>{p}</li>)}
            </ul>
          </Part>
        )}
        {item.rows.length > 0 && (
          <Part title="Information">
            <dl>
              {item.rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-t border-white/8 py-1.5 leading-[1.4] first:border-0 first:pt-0">
                  <dt className="shrink-0 text-white/60">{k}</dt>
                  <dd className="text-right text-white/90 [overflow-wrap:anywhere]">{v}</dd>
                </div>
              ))}
            </dl>
          </Part>
        )}
        {item.chips.length > 0 && (
          <Part title={list}>
            <ul className="flex flex-wrap gap-1">
              {item.chips.map((c) => <li key={c} className="rounded-[5px] bg-white/8 px-1.5 py-0.5 text-[0.92em] leading-[1.5] text-white/80">{c}</li>)}
            </ul>
          </Part>
        )}
        {item.tags.length > 0 && (
          <Part title="Tags">
            <p className="flex gap-3">
              {item.tags.map((t) => <span key={t} className="flex items-center gap-1.5 text-white/80"><Dot color={TAGS[t]} />{t}</span>)}
            </p>
          </Part>
        )}
      </div>
      {(item.actions.length > 0 || (item.opens && onFolder)) && (
        <div className="flex shrink-0 justify-around gap-1 border-t border-white/8 px-2 py-2">
          {item.actions.map((a) => <Quick key={a.label} action={a} onPicture={enlarge} />)}
          {item.opens && onFolder && <Quick action={{ label: 'Open folder', icon: Folder }} onPicture={() => onFolder(item.opens!)} />}
        </div>
      )}
    </div>
  )
}

/** A tag. `ring` keeps it visible on a selected row. */
export const Dot = ({ color, ring }: { color: string; ring?: boolean }) => (
  <span aria-hidden className={`inline-block size-2.5 shrink-0 rounded-full ${ring ? 'ring-1 ring-white/90' : ''}`} style={{ background: color }} />
)

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-4">
      <h4 className="mb-1.5 font-semibold text-white/90">{title}</h4>
      {children}
    </section>
  )
}

/** One of the round buttons at the bottom, like Finder's quick actions. */
function Quick({ action: { label, icon: Icon, href, picture, save }, onPicture }: { action: Action; onPicture: (id: string) => void }) {
  const look = 'group flex min-w-[46px] flex-col items-center gap-1 rounded-lg px-1 py-0.5 text-[10.5px] leading-[14px] text-white/75 hover:text-white'
  const inside = (
    <>
      <span className="grid size-7 place-items-center rounded-full bg-white/12 transition-colors group-hover:bg-[#0a84ff]"><Icon className="size-3.5" /></span>
      {label}
    </>
  )
  if (!href) return <button type="button" onClick={() => onPicture(picture ?? '')} className={look}>{inside}</button>
  return (
    <a href={href} {...(save ? { download: 'Kumar_Harsh_Raj_Resume.pdf' } : href.startsWith('mailto') ? {} : { target: '_blank', rel: 'noreferrer' })} className={look}>
      {inside}
    </a>
  )
}

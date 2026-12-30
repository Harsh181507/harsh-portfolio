import type { ReactNode } from 'react'
import { useCopy } from '../lib/copy'
import type { Icon } from '../lib/files'
import { mailto, profile, RESUME } from '../lib/profile'
import { usePhone } from '../lib/screen'
import { useWindows } from '../lib/windows'
import { Check, Copy, GitHub, LeetCode, LinkedIn, Mail, Paper, Pin, Spark } from '../ui/icons'
import { Initials } from '../ui/Initials'
import { Lights, Window } from '../ui/Window'

const { contact } = profile
const ROWS: { label: string; href: string; value: string; icon: Icon; color: string }[] = [
  { label: 'Email', href: mailto, value: contact.email, icon: Mail, color: '#0a7cf0' },
  { label: 'LinkedIn', href: contact.linkedin, value: contact.linkedin, icon: LinkedIn, color: '#0a66c2' },
  { label: 'GitHub', href: contact.github, value: contact.github, icon: GitHub, color: '#30343c' },
  { label: 'LeetCode', href: contact.leetcode, value: contact.leetcode, icon: LeetCode, color: '#cf6a08' },
]
const leave = (href: string) => (href.startsWith('mailto') ? {} : { target: '_blank', rel: 'noreferrer' })

/** A card from the Contacts app. */
export function ContactWindow() {
  const { dispatch } = useWindows()
  const phone = usePhone() !== null
  return (
    <Window id="contact" label="Contact" w={420} h={528} className="!rounded-[14px] bg-[#17171d]">
      <div aria-hidden className="absolute inset-x-0 top-0 h-[340px] bg-[radial-gradient(85%_75%_at_12%_0%,#8250f5,transparent),radial-gradient(85%_85%_at_100%_4%,#1f7cff,transparent),linear-gradient(#2b2bb0,#17171d)]" />
      <header data-bar className="relative z-10 flex h-10 shrink-0 cursor-grab items-center px-4 phone:h-12 phone:px-3.5"><Lights id="contact" /></header>

      <div className="scroll relative -mt-5 flex-1 px-4 pb-4 phone:px-3.5">
        {/* the mouse can hold the window here too, but a finger scrolls */}
        <div data-bar={phone ? undefined : true} className="flex cursor-grab flex-col items-center text-center">
          <Initials className="size-20 !border-2 !border-white/85 text-[29px] phone:size-[92px] phone:text-[33px]" />
          <h2 className="mt-2.5 text-[22px] font-bold leading-7 tracking-[-0.02em]">{profile.name}</h2>
          <p className="text-[13px] leading-[18px] text-white/85 phone:text-[15px] phone:leading-5">{profile.headline}</p>
          <p className="mt-2 flex items-center gap-1.5 rounded-full bg-black/25 px-2.5 text-[11px] font-medium leading-[22px] text-white/90 phone:text-[12.5px] phone:leading-[25px]">
            <span aria-hidden className="size-[7px] rounded-full bg-[#32d74b] shadow-[0_0_6px_#32d74b]" />Open to internships
          </p>
        </div>

        <div className="mt-3.5 flex justify-center gap-3">
          <Quick label="Ask Me" icon={Spark} onClick={() => dispatch({ type: 'open', id: 'ask' })} />
          <Quick label="Email" icon={Mail} href={mailto} />
          <Quick label="LinkedIn" icon={LinkedIn} href={contact.linkedin} />
          <Quick label="Resume" icon={Paper} href={RESUME} />
        </div>

        <ul className="mt-4 select-text overflow-hidden rounded-xl bg-white/[0.07] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.05)]">
          {ROWS.map((r) => <Row key={r.label} {...r} />)}
          <li className="flex items-center gap-3 pl-3">
            <Badge icon={Pin} color="#248a3d" />
            <Field label="Based in">{profile.location}</Field>
          </li>
        </ul>
      </div>
    </Window>
  )
}

/** The round buttons under the name. */
function Quick({ label, icon: Glyph, href, onClick }: { label: string; icon: Icon; href?: string; onClick?: () => void }) {
  const look = 'group flex w-[66px] flex-col items-center gap-1 rounded-lg text-[11px] font-medium leading-[14px] text-white/85 hover:text-white phone:text-[12.5px] phone:leading-4 phone:active:opacity-60'
  const inside = (
    <>
      <span className="grid size-11 place-items-center rounded-full bg-white/18 phone:size-[52px] shadow-[inset_0_1px_0_rgb(255_255_255/0.25)] transition duration-200 group-hover:scale-110 group-hover:bg-white group-hover:text-[#1b46cc]">
        <Glyph className="size-5 phone:size-[22px]" />
      </span>
      {label}
    </>
  )
  return href ? <a href={href} {...leave(href)} className={look}>{inside}</a> : <button type="button" onClick={onClick} className={look}>{inside}</button>
}

const Badge = ({ icon: Glyph, color }: { icon: Icon; color: string }) => (
  <span className="grid size-7 shrink-0 place-items-center rounded-[7px] phone:size-8 phone:rounded-lg shadow-[inset_0_1px_0_rgb(255_255_255/0.22)]" style={{ background: color }}><Glyph className="size-4" /></span>
)

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <span className="min-w-0 flex-1 py-[6.5px] phone:py-[7.5px]">
    <span className="block text-[11px] leading-[14px] text-white/60 phone:text-[12px] phone:leading-4">{label}</span>
    <span className="block truncate text-[13px] leading-[17px] text-white/95 phone:text-[14.5px] phone:leading-[19px]">{children}</span>
  </span>
)

function Row({ label, href, value, icon, color }: (typeof ROWS)[number]) {
  const [done, copy] = useCopy()
  return (
    <li className="group flex items-center gap-3 pl-3 transition-colors hover:bg-white/6">
      <Badge icon={icon} color={color} />
      <div className="flex min-w-0 flex-1 items-center border-b border-white/8 pr-2">
        <a href={href} {...leave(href)} className="flex min-w-0 flex-1 -outline-offset-2"><Field label={label}>{value.replace(/^https:\/\//, '')}</Field></a>
        <button
          type="button"
          onClick={() => copy(value)}
          aria-label={done ? 'Copied' : `Copy my ${label} address`}
          title="Copy"
          className="relative grid size-7 shrink-0 place-items-center rounded-md text-white/45 transition-colors after:absolute after:-inset-1.5 after:content-[''] hover:bg-white/12 hover:text-white phone:size-8 phone:text-white/65"
        >
          {done ? <Check className="size-3.5 text-[#32d74b] phone:size-[18px]" strokeWidth={2.6} /> : <Copy className="size-3.5 phone:size-[17px]" />}
        </button>
      </div>
    </li>
  )
}

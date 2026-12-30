/** Initials in place of a photo. */
export function Initials({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full border border-white/15 bg-[linear-gradient(135deg,#6b4be8,#1b46cc_60%,#0a1480)] font-ui font-semibold tracking-[-0.02em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_8px_30px_rgba(0,0,0,0.2)] ${className}`}
    >
      KH
    </span>
  )
}

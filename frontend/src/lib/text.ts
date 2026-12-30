export type Piece = { text: string; bold?: boolean; href?: string }

const TOKEN = /\*\*(.+?)\*\*|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])|([\w.+-]+@[\w-]+\.[\w.-]*\w)/g

/** Splits a reply into plain, bold and linked pieces. */
export function pieces(text: string): Piece[] {
  const out: Piece[] = []
  let at = 0
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index) })
    if (m[1]) out.push({ text: m[1], bold: true })
    else if (m[2]) out.push({ text: m[2].replace(/^https?:\/\/(www\.)?/, ''), href: m[2] })
    else out.push({ text: m[3], href: `mailto:${m[3]}` })
    at = m.index + m[0].length
  }
  if (at < text.length) out.push({ text: text.slice(at) })
  return out
}

const JOB_WORDS =
  /\b(responsibilit\w+|requirements?|qualifications?|we(?:'re| are) (?:looking|hiring)|you(?:'ll| will)|what you|job description|years? of experience|must have|nice to have|good to have|stipend|full[- ]time|internship|apply)\b/gi

/** True for text that reads like a pasted job post, not a question. */
export function looksLikeJob(text: string): boolean {
  const words = text.trim().split(/\s+/).length
  const hits = new Set((text.match(JOB_WORDS) ?? []).map((w) => w.toLowerCase())).size
  return words >= 40 && hits >= 2
}

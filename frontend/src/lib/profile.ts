import data from '../../../backend/app/profile.json'

/** The same facts the AI answers from. */
export const profile = data
export type Project = (typeof data.projects)[number]
export const project = (id: string): Project => data.projects.find((p) => p.id === id)!
export const repo = (p: Project): string => Object.values(p.repos)[0]
export const mailto = `mailto:${data.contact.email}`
export const RESUME = '/Resume.pdf'

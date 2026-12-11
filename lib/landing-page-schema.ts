import { z } from 'zod'

export const PAGE_THEME_TITLE = '__eventflow_page_theme__'
export const DEFAULT_PAGE_THEME = {
  background: '#ffffff',
  foreground: '#17231f',
  accent: '#245e4c',
  font: 'sans',
} as const

const text = (max: number) => z.string().trim().max(max)
const optionalHttpUrl = z.string().trim().max(2048).refine(value => {
  if (!value) return true
  try { return ['http:', 'https:'].includes(new URL(value).protocol) } catch { return false }
}, 'Use an http or https URL.')
const sectionTitle = z.string().trim().min(1).max(80).refine(value => value !== PAGE_THEME_TITLE, 'This title is reserved for page settings.')

const scheduleItem = z.object({
  id: z.string().uuid(),
  time: text(80),
  title: z.string().trim().min(1).max(120),
  description: text(600),
}).strict()

const personItem = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  role: text(120),
  description: text(600),
  imageUrl: optionalHttpUrl,
  link: optionalHttpUrl,
}).strict()

const faqItem = z.object({
  id: z.string().uuid(),
  question: z.string().trim().min(1).max(240),
  answer: z.string().trim().min(1).max(2000),
}).strict()

const sectionSchemas = [
  z.object({ kind: z.literal('about'), title: sectionTitle, content: z.object({ version: z.literal(1), kind: z.literal('about'), data: z.object({ body: text(8000) }).strict() }).strict() }).strict(),
  z.object({ kind: z.literal('schedule'), title: sectionTitle, content: z.object({ version: z.literal(1), kind: z.literal('schedule'), data: z.object({ items: z.array(scheduleItem).max(40) }).strict() }).strict() }).strict(),
  z.object({ kind: z.literal('speakers'), title: sectionTitle, content: z.object({ version: z.literal(1), kind: z.literal('speakers'), data: z.object({ items: z.array(personItem).max(40) }).strict() }).strict(), }).strict(),
  z.object({ kind: z.literal('sponsors'), title: sectionTitle, content: z.object({ version: z.literal(1), kind: z.literal('sponsors'), data: z.object({ items: z.array(personItem).max(40) }).strict() }).strict(), }).strict(),
  z.object({ kind: z.literal('venue'), title: sectionTitle, content: z.object({ version: z.literal(1), kind: z.literal('venue'), data: z.object({ address: text(240), details: text(2000), mapUrl: optionalHttpUrl }).strict() }).strict(), }).strict(),
  z.object({ kind: z.literal('faqs'), title: sectionTitle, content: z.object({ version: z.literal(1), kind: z.literal('faqs'), data: z.object({ items: z.array(faqItem).max(40) }).strict() }).strict(), }).strict(),
  z.object({ kind: z.literal('contact'), title: sectionTitle, content: z.object({ version: z.literal(1), kind: z.literal('contact'), data: z.object({ email: z.union([z.literal(''), z.email().max(254)]), phone: text(40), website: optionalHttpUrl, message: text(1000) }).strict() }).strict(), }).strict(),
] as const

export const landingSectionInputSchema = z.discriminatedUnion('kind', sectionSchemas)
export type LandingSectionKind = z.infer<typeof landingSectionInputSchema>['kind']
export type LandingSectionInput = z.infer<typeof landingSectionInputSchema>
export type LandingSectionContent = LandingSectionInput['content']

export const pageThemeSchema = z.object({
  background: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  foreground: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  font: z.enum(['sans', 'serif', 'mono']),
}).strict().superRefine((theme, context) => {
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16) / 255)
    const linear = channels.map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
  }
  const contrast = (first: string, second: string) => {
    const values = [luminance(first), luminance(second)].sort((a, b) => b - a)
    return (values[0] + 0.05) / (values[1] + 0.05)
  }
  if (contrast(theme.background, theme.foreground) < 4.5) context.addIssue({ code: 'custom', path: ['foreground'], message: 'Text and background colors need more contrast.' })
  if (contrast(theme.background, theme.accent) < 4.5) context.addIssue({ code: 'custom', path: ['accent'], message: 'Accent and background colors need more contrast.' })
})
export type PageTheme = z.infer<typeof pageThemeSchema>

export const sectionTypeByKind = {
  about: 'RICH_TEXT',
  schedule: 'SCHEDULE',
  speakers: 'CUSTOM',
  sponsors: 'CUSTOM',
  venue: 'LOCATION',
  faqs: 'FAQ',
  contact: 'CUSTOM',
} as const

export const defaultSectionValues: Record<LandingSectionKind, Omit<LandingSectionInput, 'title'>['content']> = {
  about: { version: 1, kind: 'about', data: { body: '' } },
  schedule: { version: 1, kind: 'schedule', data: { items: [] } },
  speakers: { version: 1, kind: 'speakers', data: { items: [] } },
  sponsors: { version: 1, kind: 'sponsors', data: { items: [] } },
  venue: { version: 1, kind: 'venue', data: { address: '', details: '', mapUrl: '' } },
  faqs: { version: 1, kind: 'faqs', data: { items: [] } },
  contact: { version: 1, kind: 'contact', data: { email: '', phone: '', website: '', message: '' } },
}

export const defaultSectionTitles: Record<LandingSectionKind, string> = {
  about: 'About', schedule: 'Schedule', speakers: 'Speakers', sponsors: 'Sponsors',
  venue: 'Venue', faqs: 'FAQs', contact: 'Contact',
}

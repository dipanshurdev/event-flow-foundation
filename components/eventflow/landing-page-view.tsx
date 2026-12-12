import type { CSSProperties } from 'react'
import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react'
import { DEFAULT_PAGE_THEME, landingSectionInputSchema, pageThemeSchema, type PageTheme } from '@/lib/landing-page-schema'
import { RegistrationFormView } from '@/components/eventflow/registration-form-view'
import type { RegistrationFormField } from '@/lib/registration-field-schema'

export type LandingPageSection = { id: string; title: string | null; content: unknown; sortOrder: number }
export type LandingEvent = {
  title: string
  slug: string
  description: string | null
  category: string
  banner: string | null
  logo: string | null
  venue: string | null
  eventMode: 'ONLINE' | 'OFFLINE'
  startsAt: Date | string | null
  endsAt: Date | string | null
  timezone: string
}

function object(value: unknown): Record<string, unknown> { return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {} }
function fontFamily(font: PageTheme['font']) {
  if (font === 'serif') return 'Georgia, Cambria, "Times New Roman", serif'
  if (font === 'mono') return 'ui-monospace, SFMono-Regular, Menlo, monospace'
  return 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
}
function formatDate(date: Date | string | null, timezone: string) {
  if (!date) return 'Time to be announced'
  return new Intl.DateTimeFormat('en', { dateStyle: 'full', timeStyle: 'short', timeZone: timezone }).format(new Date(date))
}

export function LandingSections({ sections }: { sections: LandingPageSection[] }) {
  return <div className="flex flex-col gap-5">{[...sections].sort((a, b) => a.sortOrder - b.sortOrder).map(section => {
    const document = object(section.content)
    const parsed = landingSectionInputSchema.safeParse({ kind: document.kind, title: section.title || 'Section', content: section.content })
    if (!parsed.success) return null
    const content = parsed.data.content
    const kind = content.kind
    return <section key={section.id} id={`section-${kind}`} className="rounded-2xl border border-black/10 bg-white/70 p-5 shadow-sm sm:p-8">
      <h2 className="text-2xl font-semibold tracking-tight">{parsed.data.title}</h2>
      {content.kind === 'about' && <p className="mt-4 whitespace-pre-wrap leading-8 opacity-80">{content.data.body}</p>}
      {content.kind === 'schedule' && <ol className="mt-5 flex flex-col gap-4">{content.data.items.map(item => <li key={item.id} className="grid gap-2 border-l-2 border-[var(--event-accent)] pl-4 sm:grid-cols-[8rem_1fr]"><span className="text-sm font-semibold text-[var(--event-accent)]">{item.time}</span><div><h3 className="font-semibold">{item.title}</h3>{item.description && <p className="mt-1 whitespace-pre-wrap text-sm leading-6 opacity-75">{item.description}</p>}</div></li>)}</ol>}
      {(content.kind === 'speakers' || content.kind === 'sponsors') && <div className="mt-5 grid gap-4 sm:grid-cols-2">{content.data.items.map(item => <article key={item.id} className="flex gap-4 rounded-xl border border-black/10 bg-white/70 p-4">{item.imageUrl && <img src={item.imageUrl} alt={item.name} className="size-16 shrink-0 rounded-lg object-cover"/>}<div className="min-w-0"><h3 className="font-semibold">{item.name}</h3>{item.role && <p className="mt-1 text-sm text-[var(--event-accent)]">{item.role}</p>}{item.description && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 opacity-75">{item.description}</p>}{item.link && <a href={item.link} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-[var(--event-accent)]">Learn more <ArrowUpRight size={14}/></a>}</div></article>)}</div>}
      {content.kind === 'venue' && <div className="mt-4"><p className="font-semibold">{content.data.address || 'Location details coming soon'}</p>{content.data.details && <p className="mt-2 whitespace-pre-wrap leading-7 opacity-75">{content.data.details}</p>}{content.data.mapUrl && <a href={content.data.mapUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[var(--event-accent)]"><MapPin size={16}/> Open map <ArrowUpRight size={14}/></a>}</div>}
      {content.kind === 'faqs' && <div className="mt-4 divide-y divide-black/10">{content.data.items.map(item => <details key={item.id} className="py-4"><summary className="cursor-pointer font-semibold">{item.question}</summary><p className="mt-3 whitespace-pre-wrap leading-7 opacity-75">{item.answer}</p></details>)}</div>}
      {content.kind === 'contact' && <div className="mt-4"><p className="whitespace-pre-wrap leading-7 opacity-75">{content.data.message}</p><div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-[var(--event-accent)]">{content.data.email && <a href={`mailto:${content.data.email}`}>{content.data.email}</a>}{content.data.phone && <a href={`tel:${content.data.phone}`}>{content.data.phone}</a>}{content.data.website && <a href={content.data.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1">Website <ArrowUpRight size={14}/></a>}</div></div>}
    </section>
  })}</div>
}

export function LandingPageView({ event, sections, theme: proposedTheme, registrationFields = [] }: { event: LandingEvent; sections: LandingPageSection[]; theme: unknown; registrationFields?: RegistrationFormField[] }) {
  const parsedTheme = pageThemeSchema.safeParse(proposedTheme)
  const theme = parsedTheme.success ? parsedTheme.data : DEFAULT_PAGE_THEME
  const style = {
    '--event-background': theme.background,
    '--event-foreground': theme.foreground,
    '--event-accent': theme.accent,
    backgroundColor: theme.background,
    color: theme.foreground,
    fontFamily: fontFamily(theme.font),
  } as CSSProperties
  return <main style={style} className="min-h-screen px-4 py-5 sm:px-8 sm:py-10"><div className="mx-auto max-w-5xl"><header className="overflow-hidden rounded-3xl border border-black/10 bg-white/50 shadow-sm">
    {event.banner && <img src={event.banner} alt="" className="max-h-[28rem] w-full object-cover"/>}
    <div className="p-6 sm:p-10">{event.logo && <img src={event.logo} alt={`${event.title} logo`} className="mb-6 max-h-16 max-w-48 object-contain object-left"/>}<p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--event-accent)]">{event.category}</p><h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">{event.title}</h1>{event.description && <p className="mt-5 max-w-3xl whitespace-pre-wrap text-base leading-8 opacity-80 sm:text-lg">{event.description}</p>}<div className="mt-6 flex flex-col gap-3 text-sm opacity-80 sm:flex-row sm:flex-wrap sm:gap-6"><span className="inline-flex items-center gap-2"><CalendarDays size={17}/>{formatDate(event.startsAt, event.timezone)}{event.endsAt ? ` – ${formatDate(event.endsAt, event.timezone)}` : ''}</span><span className="inline-flex items-center gap-2"><MapPin size={17}/>{event.venue || (event.eventMode === 'ONLINE' ? 'Online event' : 'Venue details coming soon')}</span></div><a href="#registration" className="mt-8 inline-flex min-h-12 items-center justify-center rounded-lg bg-[var(--event-accent)] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--event-accent)]">Register for this event <ArrowUpRight className="ml-2" size={17}/></a></div>
  </header><div className="mt-6"><LandingSections sections={sections}/></div><RegistrationFormView fields={registrationFields}/><footer className="py-8 text-center text-xs opacity-60">Event details provided by the event organizer.</footer></div></main>
}

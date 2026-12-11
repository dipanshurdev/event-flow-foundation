import Link from 'next/link'
import { ArrowRight, CalendarCheck, CalendarDays, Plus, Ticket, UsersRound } from 'lucide-react'
import { requireOrganizationSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(part => part[0] ?? '').join('').toUpperCase()
}

function formatEventDate(date: Date, timezone: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: '2-digit', hour: 'numeric', minute: '2-digit', timeZone: timezone }).format(date)
}

export default async function DashboardPage() {
  const session = await requireOrganizationSession()
  const organizationId = session.organizationId
  const now = new Date()
  const [totalEvents, publishedEvents, totalRegistrations, upcomingCount, upcomingEvents, recentRegistrations] = await Promise.all([
    prisma.event.count({ where: { organizationId } }),
    prisma.event.count({ where: { organizationId, status: 'PUBLISHED' } }),
    prisma.registration.count({ where: { event: { organizationId } } }),
    prisma.event.count({ where: { organizationId, startsAt: { gte: now } } }),
    prisma.event.findMany({
      where: { organizationId, startsAt: { gte: now } },
      orderBy: { startsAt: 'asc' },
      take: 4,
      select: { id: true, title: true, category: true, status: true, startsAt: true, timezone: true, venue: true, eventMode: true, _count: { select: { registrations: true } } },
    }),
    prisma.registration.findMany({
      where: { event: { organizationId } },
      orderBy: { registeredAt: 'desc' },
      take: 4,
      select: { id: true, fullName: true, registeredAt: true, event: { select: { title: true } } },
    }),
  ])

  const today = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(now)
  const stats = [
    { label: 'Total events', value: totalEvents.toLocaleString(), note: 'In your workspace', icon: CalendarDays },
    { label: 'Published events', value: publishedEvents.toLocaleString(), note: 'Visible to attendees', icon: CalendarCheck },
    { label: 'Registrations', value: totalRegistrations.toLocaleString(), note: 'Across your events', icon: UsersRound },
    { label: 'Upcoming events', value: upcomingCount.toLocaleString(), note: 'On your calendar', icon: Ticket },
  ]

  return <main className="mx-auto flex w-full max-w-[1500px] flex-col gap-8 px-5 py-8 sm:px-8 lg:px-10 lg:py-10"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-medium text-muted-foreground">{today}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Good morning, {session.organization.name}<span className="text-accent">.</span></h1><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Here’s what’s happening with your events.</p></div><Link href="/dashboard/events/new" className="hidden items-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground md:inline-flex"><Plus size={16}/> Create event</Link></div><section aria-label="Event statistics" className="grid grid-cols-2 gap-4 xl:grid-cols-4">{stats.map(({ label, value, note, icon: Icon }) => <div key={label} className="rounded-lg border bg-card p-5"><div className="flex items-center justify-between gap-2"><span className="text-sm font-medium text-muted-foreground">{label}</span><span className="flex size-9 items-center justify-center rounded-md bg-secondary text-primary"><Icon size={17}/></span></div><p className="mt-5 text-3xl font-semibold tracking-tight">{value}</p><p className="mt-2 text-xs text-muted-foreground">{note}</p></div>)}</section><div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]"><section className="rounded-lg border bg-card"><div className="flex items-center justify-between gap-3 border-b px-6 py-5"><div><h2 className="text-base font-semibold">Upcoming events</h2><p className="mt-1 text-xs text-muted-foreground">The next events in your calendar.</p></div><Link href="/dashboard/events?view=upcoming" className="flex items-center gap-1 text-xs font-semibold text-primary">View all <ArrowRight size={15}/></Link></div><div className="flex flex-col">{upcomingEvents.length ? upcomingEvents.map(event => <Link key={event.id} href={`/dashboard/events/${event.id}/edit`} className="flex items-center gap-4 border-b px-6 py-4 last:border-0 hover:bg-secondary/40"><div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-md bg-secondary"><CalendarDays size={18} className="text-primary"/></div><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-semibold">{event.title}</h3><p className="mt-1 truncate text-xs text-muted-foreground">{event.startsAt ? formatEventDate(event.startsAt, event.timezone) : 'Date not set'} · {event.venue || (event.eventMode === 'ONLINE' ? 'Online event' : 'Venue not set')}</p></div><div className="hidden text-right sm:block"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${event.status === 'PUBLISHED' ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground'}`}>{event.status === 'PUBLISHED' ? 'Published' : event.status.charAt(0) + event.status.slice(1).toLowerCase()}</span><p className="mt-1.5 text-xs text-muted-foreground">{event._count.registrations} registered</p></div></Link>) : <p className="p-6 text-sm text-muted-foreground">No upcoming events yet. Create your first event to get started.</p>}</div></section><section className="rounded-lg border bg-card"><div className="flex items-center justify-between border-b px-6 py-5"><div><h2 className="text-base font-semibold">Recent registrations</h2><p className="mt-1 text-xs text-muted-foreground">The latest people joining your events.</p></div></div><div>{recentRegistrations.length ? recentRegistrations.map((person, index) => <div key={person.id} className="flex items-center gap-3 border-b px-6 py-4 last:border-0"><span className={`flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${index === 1 ? 'bg-accent/30 text-foreground' : 'bg-primary/10 text-primary'}`}>{initials(person.fullName)}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{person.fullName}</p><p className="mt-1 truncate text-xs text-muted-foreground">{person.event.title}</p></div><span className="whitespace-nowrap text-xs text-muted-foreground">{new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(person.registeredAt)}</span></div>) : <p className="p-6 text-sm text-muted-foreground">No registrations yet. They’ll appear here when people sign up.</p>}</div></section></div><div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-primary px-7 py-6 text-primary-foreground"><div><p className="text-xs font-semibold uppercase tracking-[0.15em] text-primary-foreground/70">The next great gathering</p><h2 className="mt-2 text-xl font-semibold">Have something in mind?</h2><p className="mt-1 text-sm text-primary-foreground/75">Bring your next event to life, one detail at a time.</p></div><Link href="/dashboard/events/new" className="inline-flex items-center gap-2 rounded-md bg-card px-4 py-3 text-sm font-semibold text-primary">Create an event <ArrowRight size={16}/></Link></div></main>
}

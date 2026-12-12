'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { CalendarDays, ClipboardList, Layers, MapPin, Pencil, Plus, Search, Ticket, Trash2, UsersRound } from 'lucide-react'

type EventItem = {
  id: string
  title: string
  category: string
  venue: string | null
  eventMode: 'ONLINE' | 'OFFLINE'
  startsAt: string | null
  endsAt: string | null
  timezone: string
  status: 'DRAFT' | 'PUBLISHED' | 'CANCELLED' | 'COMPLETED'
  capacity: number | null
  registrationCount: number
}

type View = 'all' | 'upcoming' | 'past'

function readableStatus(status: EventItem['status']) {
  return status.charAt(0) + status.slice(1).toLowerCase()
}

function formatDate(date: string | null, timezone: string) {
  if (!date) return 'Date not set'
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: timezone }).format(new Date(date))
}

export function EventList() {
  const [events, setEvents] = useState<EventItem[]>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All categories')
  const [view, setView] = useState<View>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState('')

  const loadEvents = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`/api/events?view=${view}`, { cache: 'no-store' })
      const result = await response.json() as { events?: EventItem[]; error?: string }
      if (!response.ok) throw new Error(result.error ?? 'We could not load your events.')
      setEvents(result.events ?? [])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not load your events.')
    } finally {
      setLoading(false)
    }
  }, [view])

  useEffect(() => { void loadEvents() }, [loadEvents])

  const categories = useMemo(() => ['All categories', ...new Set(events.map(event => event.category))], [events])
  const filtered = useMemo(() => events.filter(event => (category === 'All categories' || event.category === category) && `${event.title} ${event.venue ?? ''}`.toLowerCase().includes(search.toLowerCase().trim())), [events, category, search])

  async function deleteEvent(event: EventItem) {
    if (!window.confirm(`Delete “${event.title}”? Events with registrations cannot be deleted.`)) return
    setDeletingId(event.id)
    setError('')
    try {
      const response = await fetch(`/api/events/${event.id}`, { method: 'DELETE' })
      const result = await response.json() as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'We could not delete this event.')
      setEvents(current => current.filter(item => item.id !== event.id))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not delete this event.')
    } finally {
      setDeletingId('')
    }
  }

  const views: { value: View; label: string }[] = [{ value: 'all', label: 'All events' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'past', label: 'Past' }]

  return <main className="mx-auto flex max-w-[1500px] flex-col gap-8 px-5 py-8 sm:px-8 lg:px-10 lg:py-10"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-medium text-muted-foreground">Your workspace / Events</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Your events<span className="text-accent">.</span></h1><p className="mt-2 text-sm text-muted-foreground">All your gatherings, in one place.</p></div><Link href="/dashboard/events/new" className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"><Plus size={16}/> Create event</Link></div><section><div className="flex flex-wrap items-end justify-between gap-4"><div><div className="flex flex-wrap gap-2" role="group" aria-label="Filter events by date"><h2 className="sr-only">Event views</h2>{views.map(item => <button key={item.value} onClick={() => setView(item.value)} aria-pressed={view === item.value} className={`rounded-md px-3 py-2 text-sm font-semibold ${view === item.value ? 'bg-primary text-primary-foreground' : 'border bg-card text-muted-foreground hover:text-foreground'}`}>{item.label}</button>)}</div><p className="mt-3 text-sm text-muted-foreground">Manage and keep track of your events.</p></div><div className="flex w-full flex-wrap gap-3 sm:w-auto"><label className="relative flex min-w-48 flex-1 items-center"><Search size={16} className="pointer-events-none absolute left-3 text-muted-foreground"/><span className="sr-only">Search events</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search events..." className="h-10 w-full rounded-md border bg-card pl-9 pr-3 text-sm"/></label><label><span className="sr-only">Filter by category</span><select value={category} onChange={event => setCategory(event.target.value)} className="h-10 rounded-md border bg-card px-3 text-sm">{categories.map(item => <option key={item}>{item}</option>)}</select></label></div></div>{error && <p role="alert" className="mt-5 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}{loading ? <div role="status" className="mt-6 rounded-lg border bg-card p-8 text-sm text-muted-foreground">Loading your events…</div> : filtered.length ? <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{filtered.map(event => <article key={event.id} className="rounded-lg border bg-card p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{event.category}</p><h3 className="mt-1 text-lg font-semibold">{event.title}</h3></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${event.status === 'PUBLISHED' ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground'}`}>{readableStatus(event.status)}</span></div><div className="mt-5 flex flex-col gap-3 text-sm text-muted-foreground"><p className="flex items-center gap-2"><CalendarDays size={16}/>{formatDate(event.startsAt, event.timezone)}</p><p className="flex items-center gap-2"><MapPin size={16}/>{event.venue || (event.eventMode === 'ONLINE' ? 'Online event' : 'Venue not set')}</p><p className="flex items-center gap-2"><UsersRound size={16}/>{event.registrationCount}{event.capacity ? ` / ${event.capacity}` : ''} registrations</p></div><div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4"><div className="flex flex-wrap items-center gap-4"><Link href={`/dashboard/events/${event.id}/landing-page`} className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><Layers size={15}/> Page builder</Link><Link href={`/dashboard/events/${event.id}/registration-form`} className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ClipboardList size={15}/> Form builder</Link><Link href={`/dashboard/events/${event.id}/tickets`} className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><Ticket size={15}/> Tickets</Link><Link href={`/dashboard/events/${event.id}/edit`} className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground"><Pencil size={15}/> Edit event</Link></div><button type="button" disabled={deletingId === event.id} onClick={() => void deleteEvent(event)} className="inline-flex items-center gap-2 text-sm font-medium text-destructive disabled:opacity-50"><Trash2 size={15}/>{deletingId === event.id ? 'Deleting…' : 'Delete'}</button></div></article>)}</div> : <div className="mt-6 flex flex-col items-center rounded-lg border border-dashed bg-card px-6 py-16 text-center"><CalendarDays size={25} className="text-primary"/><h3 className="mt-4 font-semibold">{events.length ? 'No events found' : 'No events yet'}</h3><p className="mt-2 max-w-sm text-sm text-muted-foreground">{events.length ? 'Try another search or category, or create a new event.' : 'Create your first event to start bringing people together.'}</p><Link href="/dashboard/events/new" className="mt-5 text-sm font-semibold text-primary">Create an event <Plus size={14} className="inline"/></Link></div>}</section></main>
}

'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Info, Ticket } from 'lucide-react'
import { Button } from '@/components/ui/button'

const input = 'h-11 w-full rounded-md border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground'
const label = 'flex flex-col gap-2 text-sm font-medium'

type EventValues = {
  title: string
  description: string
  category: string
  startsAt: string
  endsAt: string
  timezone: string
  eventMode: 'ONLINE' | 'OFFLINE'
  venue: string
  capacity: string
  registrationOpensAt: string
  registrationClosesAt: string
  organizerName: string
  contactEmail: string
  contactPhone: string
  banner: string
  logo: string
  status: 'DRAFT' | 'PUBLISHED'
}

const emptyEvent: EventValues = {
  title: '', description: '', category: '', startsAt: '', endsAt: '', timezone: 'Asia/Kolkata',
  eventMode: 'OFFLINE', venue: '', capacity: '', registrationOpensAt: '', registrationClosesAt: '',
  organizerName: '', contactEmail: '', contactPhone: '', banner: '', logo: '', status: 'DRAFT',
}

export function EventForm({ eventId }: { eventId?: string }) {
  const router = useRouter()
  const editing = Boolean(eventId)
  const [values, setValues] = useState<EventValues>(emptyEvent)
  const [loading, setLoading] = useState(editing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (!eventId) return
    let cancelled = false
    fetch(`/api/events/${eventId}`, { cache: 'no-store' })
      .then(async response => {
        const result = await response.json() as { event?: Record<string, unknown>; error?: string }
        if (!response.ok || !result.event) throw new Error(result.error ?? 'We could not load this event.')
        if (cancelled) return
        const event = result.event
        setValues({
          title: String(event.title ?? ''),
          description: String(event.description ?? ''),
          category: String(event.category ?? ''),
          startsAt: String(event.startsAtLocal ?? ''),
          endsAt: String(event.endsAtLocal ?? ''),
          timezone: String(event.timezone ?? 'Asia/Kolkata'),
          eventMode: event.eventMode === 'ONLINE' ? 'ONLINE' : 'OFFLINE',
          venue: String(event.venue ?? ''),
          capacity: event.capacity == null ? '' : String(event.capacity),
          registrationOpensAt: String(event.registrationOpensAtLocal ?? ''),
          registrationClosesAt: String(event.registrationClosesAtLocal ?? ''),
          organizerName: String(event.organizerName ?? ''),
          contactEmail: String(event.contactEmail ?? ''),
          contactPhone: String(event.contactPhone ?? ''),
          banner: String(event.banner ?? ''),
          logo: String(event.logo ?? ''),
          status: event.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
        })
      })
      .catch(reason => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'We could not load this event.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [eventId])

  function update<K extends keyof EventValues>(field: K, value: EventValues[K]) {
    setValues(current => ({ ...current, [field]: value }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    setSuccess('')
    const payload = { ...values, capacity: values.capacity.trim() ? Number(values.capacity) : null }
    try {
      const response = await fetch(editing ? `/api/events/${eventId}` : '/api/events', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await response.json() as { error?: string }
      if (!response.ok) {
        setError(result.error ?? 'We could not save this event. Please review the details.')
        return
      }
      setSuccess(values.status === 'PUBLISHED' ? 'Event published successfully.' : 'Draft saved successfully.')
      window.setTimeout(() => {
        router.push('/dashboard/events')
        router.refresh()
      }, 350)
    } catch {
      setError('We could not reach EventFlow. Check your connection and try again.')
    } finally {
      setSaving(false)
    }
  }

  return <main className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-8 sm:px-8 lg:px-10 lg:py-10"><div><Link href="/dashboard/events" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft size={16}/> Back to events</Link>{editing && <Link href={`/dashboard/events/${eventId}/tickets`} className="ml-5 inline-flex items-center gap-2 text-sm font-semibold text-primary"><Ticket size={15}/> Ticket categories</Link>}<h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">{editing ? 'Edit event' : 'Create an event'}<span className="text-accent">.</span></h1><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{editing ? 'Update the details for your gathering.' : 'Every great gathering starts with a few details.'}</p></div>{loading ? <div role="status" className="rounded-lg border bg-card p-8 text-sm text-muted-foreground">Loading event details…</div> : <div className="grid items-start gap-6 lg:grid-cols-[1fr_280px]"><form onSubmit={submit} className="flex min-w-0 flex-col gap-6"><section className="rounded-lg border bg-card"><div className="border-b px-6 py-5"><h2 className="font-semibold">The essentials</h2><p className="mt-1 text-sm text-muted-foreground">Let’s start with the basics of your event.</p></div><div className="flex flex-col gap-5 p-6"><label className={label}>Event name<input value={values.title} onChange={e => update('title', e.target.value)} className={input} required minLength={2} maxLength={120} placeholder="Give your event a name" /></label><label className={label}>Description<textarea value={values.description} onChange={e => update('description', e.target.value)} rows={5} maxLength={2000} placeholder="Tell people what makes your event special..." className="w-full resize-y rounded-md border bg-card px-3 py-3 text-sm font-normal placeholder:text-muted-foreground"/></label><label className={label}>Category<select required value={values.category} onChange={e => update('category', e.target.value)} className={input}><option value="" disabled>Select a category</option><option>Conference</option><option>Networking</option><option>Workshop</option><option>Community</option><option>Other</option></select></label><div className="grid gap-5 sm:grid-cols-2"><label className={label}>Event banner URL<input value={values.banner} onChange={e => update('banner', e.target.value)} type="url" maxLength={2048} className={input} placeholder="https://…" /></label><label className={label}>Organization logo URL<input value={values.logo} onChange={e => update('logo', e.target.value)} type="url" maxLength={2048} className={input} placeholder="https://…" /></label></div></div></section><section className="rounded-lg border bg-card"><div className="border-b px-6 py-5"><h2 className="font-semibold">Date & location</h2><p className="mt-1 text-sm text-muted-foreground">Choose the event times in the timezone shown below.</p></div><div className="flex flex-col gap-5 p-6"><div className="grid gap-5 sm:grid-cols-2"><label className={label}>Start date and time<input type="datetime-local" required value={values.startsAt} onChange={e => update('startsAt', e.target.value)} className={input}/></label><label className={label}>End date and time<input type="datetime-local" required value={values.endsAt} onChange={e => update('endsAt', e.target.value)} className={input}/></label></div><label className={label}>Timezone<input required value={values.timezone} onChange={e => update('timezone', e.target.value)} list="timezone-options" maxLength={80} className={input} placeholder="Asia/Kolkata"/><datalist id="timezone-options"><option value="Asia/Kolkata"/><option value="UTC"/><option value="America/New_York"/><option value="Europe/London"/></datalist></label><div className="grid gap-5 sm:grid-cols-2"><label className={label}>Event mode<select value={values.eventMode} onChange={e => update('eventMode', e.target.value as EventValues['eventMode'])} className={input}><option value="OFFLINE">In person</option><option value="ONLINE">Online</option></select></label><label className={label}>Venue or online details<input value={values.venue} onChange={e => update('venue', e.target.value)} maxLength={240} className={input} placeholder={values.eventMode === 'ONLINE' ? 'Meeting link or platform' : 'Venue or address'} /></label></div></div></section><section className="rounded-lg border bg-card"><div className="border-b px-6 py-5"><h2 className="font-semibold">Registration window</h2><p className="mt-1 text-sm text-muted-foreground">Optionally control when registration opens and closes.</p></div><div className="grid gap-5 p-6 sm:grid-cols-2"><label className={label}>Registration opens<input type="datetime-local" value={values.registrationOpensAt} onChange={e => update('registrationOpensAt', e.target.value)} className={input}/></label><label className={label}>Registration closes<input type="datetime-local" value={values.registrationClosesAt} onChange={e => update('registrationClosesAt', e.target.value)} className={input}/></label></div></section><section className="rounded-lg border bg-card"><div className="border-b px-6 py-5"><h2 className="font-semibold">Organizer details</h2><p className="mt-1 text-sm text-muted-foreground">Let guests know who to contact.</p></div><div className="grid gap-5 p-6 sm:grid-cols-2"><label className={label}>Organizer name<input value={values.organizerName} onChange={e => update('organizerName', e.target.value)} maxLength={120} className={input} placeholder="Organizer name" /></label><label className={label}>Contact email<input value={values.contactEmail} onChange={e => update('contactEmail', e.target.value)} type="email" maxLength={254} className={input} placeholder="hello@organization.com" /></label><label className={label}>Contact phone<input value={values.contactPhone} onChange={e => update('contactPhone', e.target.value)} maxLength={40} className={input} placeholder="Phone number" /></label><label className={label}>Event capacity<input value={values.capacity} onChange={e => update('capacity', e.target.value)} type="number" min="1" step="1" max="2147483647" className={input} placeholder="Leave blank for unlimited" /></label></div></section><section className="rounded-lg border bg-card"><div className="border-b px-6 py-5"><h2 className="font-semibold">Publishing</h2><p className="mt-1 text-sm text-muted-foreground">New events start as drafts unless you choose to publish.</p></div><div className="p-6"><label className={label}>Event status<select value={values.status} onChange={e => update('status', e.target.value as EventValues['status'])} className={input}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></select></label></div></section>{error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}{success && <p role="status" className="rounded-md border border-primary/20 bg-primary/5 p-3 text-sm text-primary">{success}</p>}<div className="flex flex-wrap items-center justify-between gap-4"><Link href="/dashboard/events" className="text-sm font-semibold text-muted-foreground">Cancel</Link><Button type="submit" size="lg" disabled={saving}>{saving ? 'Saving…' : values.status === 'PUBLISHED' ? 'Save & publish' : 'Save draft'} {!saving && <ArrowRight data-icon="inline-end" />}</Button></div></form><aside className="rounded-lg border bg-card p-5"><div className="flex size-10 items-center justify-center rounded-md bg-secondary text-primary"><Info size={19}/></div><h2 className="mt-4 text-sm font-semibold">A little heads-up</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Your event belongs to this organization. Registration records prevent deletion, so they cannot be removed accidentally with an event.</p><div className="my-5 border-t"/><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Good events start here</p><ul className="mt-3 flex list-disc flex-col gap-2 pl-4 text-xs leading-relaxed text-muted-foreground"><li>Give your event a clear, memorable name.</li><li>Tell people what to expect.</li><li>Double-check the date and timezone.</li></ul></aside></div>}</main>
}

'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowLeft, ArrowUp, CalendarClock, Plus, Save, Ticket, Trash2 } from 'lucide-react'
import { dateTimeForInput } from '@/lib/event-validation'
import { ticketCategoryInputSchema } from '@/lib/ticket-category-schema'

type Category = {
  id: string
  name: string
  description: string
  quantity: number
  soldCount: number
  remainingQuantity: number
  sortOrder: number
  salesStartAt: string
  salesEndAt: string
}
type EventInfo = {
  title: string
  slug: string
  status: 'DRAFT' | 'PUBLISHED'
  capacity: number | null
  timezone: string
  startsAt: string | null
  registrationOpensAt: string | null
  registrationClosesAt: string | null
}
type Totals = {
  allocatedQuantity: number
  soldQuantity: number
  remainingTicketQuantity: number
  activeRegistrations: number
  allocatedCapacity: number
  remainingEventCapacity: number | null
}
type ApiResponse = { event?: EventInfo; categories?: Category[]; category?: Category; totals?: Totals; error?: string }
type CategoryValues = { name: string; description: string; quantity: string; salesStartAt: string; salesEndAt: string }

const blankValues: CategoryValues = { name: '', description: '', quantity: '', salesStartAt: '', salesEndAt: '' }
const inputClass = 'h-10 w-full rounded-md border bg-background px-3 text-sm'
const labelClass = 'flex flex-col gap-2 text-sm font-medium'

function localCategory(category: Category, timezone: string): Category {
  return {
    ...category,
    salesStartAt: dateTimeForInput(category.salesStartAt, timezone),
    salesEndAt: dateTimeForInput(category.salesEndAt, timezone),
  }
}

function formatWindow(start: string, end: string, timezone: string) {
  const format = (value: string) => value ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: timezone }).format(new Date(value)) : ''
  const opening = format(start)
  const closing = format(end)
  if (opening && closing) return `${opening} – ${closing}`
  if (opening) return `Opens ${opening}`
  if (closing) return `Closes ${closing}`
  return 'Uses the event registration window'
}

export function TicketCategoryManager({ eventId }: { eventId: string }) {
  const [event, setEvent] = useState<EventInfo | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [totals, setTotals] = useState<Totals | null>(null)
  const [values, setValues] = useState<CategoryValues>(blankValues)
  const [editingId, setEditingId] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`/api/events/${eventId}/ticket-categories`, { cache: 'no-store' })
      const result = await response.json() as ApiResponse
      if (!response.ok || !result.event || !result.totals) throw new Error(result.error ?? 'We could not load ticket categories.')
      setEvent(result.event)
      setCategories((result.categories ?? []).map(category => localCategory(category, result.event!.timezone)))
      setTotals(result.totals)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not load ticket categories.')
    } finally {
      setLoading(false)
    }
  }, [eventId])

  useEffect(() => { void load() }, [load])

  function updateValue(field: keyof CategoryValues, value: string) {
    setValues(current => ({ ...current, [field]: value }))
    setMessage('')
  }

  function startEdit(category: Category) {
    setEditingId(category.id)
    setValues({ name: category.name, description: category.description, quantity: String(category.quantity), salesStartAt: category.salesStartAt, salesEndAt: category.salesEndAt })
    setError('')
    setMessage('')
  }

  function resetForm() {
    setEditingId('')
    setValues(blankValues)
  }

  async function saveCategory(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (busy) return
    const payload = {
      name: values.name,
      description: values.description,
      quantity: Number(values.quantity),
      salesStartAt: values.salesStartAt,
      salesEndAt: values.salesEndAt,
      price: 0,
    }
    const parsed = ticketCategoryInputSchema.safeParse(payload)
    if (!parsed.success) {
      setError('Enter a category name and positive whole-number quantity. Check the ticket sales dates.')
      setMessage('')
      return
    }
    setBusy('save')
    setError('')
    setMessage('')
    try {
      const response = await fetch(editingId ? `/api/events/${eventId}/ticket-categories/${editingId}` : `/api/events/${eventId}/ticket-categories`, {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      })
      const result = await response.json() as ApiResponse
      if (!response.ok) throw new Error(result.error ?? 'We could not save this ticket category.')
      resetForm()
      setMessage(editingId ? 'Ticket category updated.' : 'Ticket category created.')
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not save this ticket category.')
    } finally {
      setBusy('')
    }
  }

  async function deleteCategory(category: Category) {
    if (!window.confirm(`Delete “${category.name}”? Categories with sold tickets or registrations cannot be deleted.`)) return
    setBusy(category.id)
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/events/${eventId}/ticket-categories/${category.id}`, { method: 'DELETE' })
      const result = await response.json() as ApiResponse
      if (!response.ok) throw new Error(result.error ?? 'We could not delete this category.')
      if (editingId === category.id) resetForm()
      setMessage('Ticket category deleted.')
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not delete this category.')
    } finally {
      setBusy('')
    }
  }

  async function moveCategory(index: number, direction: -1 | 1) {
    const target = index + direction
    if (busy || target < 0 || target >= categories.length) return
    const reordered = [...categories]
    ;[reordered[index], reordered[target]] = [reordered[target], reordered[index]]
    setBusy('order')
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/events/${eventId}/ticket-categories/order`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryIds: reordered.map(category => category.id) }),
      })
      const result = await response.json() as ApiResponse
      if (!response.ok) throw new Error(result.error ?? 'We could not save the category order.')
      setCategories(reordered.map((category, position) => ({ ...category, sortOrder: (position + 1) * 100 })))
      setMessage('Category order saved.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not save the category order.')
    } finally {
      setBusy('')
    }
  }

  if (loading) return <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 lg:px-10"><p role="status" className="rounded-lg border bg-card p-8 text-sm text-muted-foreground">Loading ticket categories…</p></main>
  if (!event || !totals) return <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 lg:px-10"><p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">{error || 'This event could not be found.'}</p><Link href="/dashboard/events" className="mt-4 inline-block text-sm font-semibold text-primary">Back to events</Link></main>

  const stats = [
    { label: 'Total event capacity', value: event.capacity === null ? 'Unlimited' : event.capacity.toLocaleString(), note: 'Maximum registrations' },
    { label: 'Allocated tickets', value: totals.allocatedQuantity.toLocaleString(), note: 'Across all categories' },
    { label: 'Sold tickets', value: totals.soldQuantity.toLocaleString(), note: `${totals.activeRegistrations.toLocaleString()} active registrations` },
    { label: 'Remaining tickets', value: totals.remainingTicketQuantity.toLocaleString(), note: 'Across configured categories' },
    { label: 'Remaining event capacity', value: totals.remainingEventCapacity === null ? 'Unlimited' : totals.remainingEventCapacity.toLocaleString(), note: 'After allocations and registrations' },
  ]

  return <main className="mx-auto flex max-w-[1500px] flex-col gap-7 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><Link href={`/dashboard/events/${eventId}/edit`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft size={16}/>Back to event</Link><p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-primary">Ticket categories</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{event.title}</h1><p className="mt-2 text-sm text-muted-foreground">Manage free ticket allocations. All categories use INR at ₹0.</p></div><div className="flex flex-wrap gap-3"><Link href={`/dashboard/events/${eventId}/registration-form`} className="inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2.5 text-sm font-semibold">Registration form</Link>{event.status === 'PUBLISHED' && <Link href={`/events/${event.slug}`} className="inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2.5 text-sm font-semibold">Open public page</Link>}</div></div>
    {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
    {message && <p role="status" className="rounded-md border border-primary/20 bg-primary/5 p-3 text-sm text-primary">{message}</p>}
    <section aria-label="Ticket capacity overview" className="grid grid-cols-2 gap-4 xl:grid-cols-5">{stats.map(stat => <article key={stat.label} className="rounded-lg border bg-card p-5"><p className="text-sm font-medium text-muted-foreground">{stat.label}</p><p className="mt-4 text-2xl font-semibold tracking-tight">{stat.value}</p><p className="mt-2 text-xs text-muted-foreground">{stat.note}</p></article>)}</section>
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
      <section className="rounded-lg border bg-card p-5 sm:p-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-semibold">Your categories</h2><p className="mt-1 text-sm text-muted-foreground">Categories are ordered as they will be offered later.</p></div><span className="text-xs text-muted-foreground">{categories.length} of 40</span></div>
        {categories.length === 0 ? <div className="mt-5 rounded-md border border-dashed p-8 text-center"><Ticket size={24} className="mx-auto text-primary"/><h3 className="mt-3 font-semibold">No ticket categories yet</h3><p className="mt-2 text-sm text-muted-foreground">Add a free category to allocate seats for this event.</p></div> : <div className="mt-5 flex flex-col gap-4">{categories.map((category, index) => <article key={category.id} className="rounded-lg border bg-background p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-semibold">{category.name}</h3>{category.description && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{category.description}</p>}<p className="mt-2 inline-flex items-center gap-2 text-xs text-muted-foreground"><CalendarClock size={14}/>{formatWindow(category.salesStartAt, category.salesEndAt, event.timezone)}</p></div><div className="flex items-center gap-1"><button type="button" disabled={index === 0 || busy !== ''} onClick={() => void moveCategory(index, -1)} aria-label={`Move ${category.name} up`} className="rounded border p-2 text-muted-foreground disabled:opacity-35"><ArrowUp size={15}/></button><button type="button" disabled={index === categories.length - 1 || busy !== ''} onClick={() => void moveCategory(index, 1)} aria-label={`Move ${category.name} down`} className="rounded border p-2 text-muted-foreground disabled:opacity-35"><ArrowDown size={15}/></button></div></div><div className="mt-4 grid grid-cols-3 gap-3 border-t pt-4 text-center"><div><p className="text-lg font-semibold">{category.quantity}</p><p className="text-xs text-muted-foreground">Quantity</p></div><div><p className="text-lg font-semibold">{category.soldCount}</p><p className="text-xs text-muted-foreground">Sold</p></div><div><p className="text-lg font-semibold">{category.remainingQuantity}</p><p className="text-xs text-muted-foreground">Remaining</p></div></div><div className="mt-4 flex flex-wrap justify-between gap-3 border-t pt-4"><button type="button" disabled={busy !== ''} onClick={() => startEdit(category)} className="text-sm font-semibold text-primary disabled:opacity-50">Edit category</button><button type="button" disabled={busy !== ''} onClick={() => void deleteCategory(category)} className="inline-flex items-center gap-2 text-sm font-medium text-destructive disabled:opacity-50"><Trash2 size={15}/>{busy === category.id ? 'Deleting…' : 'Delete'}</button></div></article>)}</div>}
      </section>
      <section className="rounded-lg border bg-card p-5 sm:p-6"><div><h2 className="text-lg font-semibold">{editingId ? 'Edit category' : 'Create a category'}</h2><p className="mt-1 text-sm text-muted-foreground">Ticket prices are locked to free for this assignment.</p></div><form onSubmit={saveCategory} className="mt-5 flex flex-col gap-4">
        <label className={labelClass}>Category name<input required minLength={1} maxLength={120} value={values.name} onChange={event => updateValue('name', event.target.value)} className={inputClass} placeholder="General admission"/></label>
        <label className={labelClass}>Description (optional)<textarea maxLength={500} rows={3} value={values.description} onChange={event => updateValue('description', event.target.value)} className="w-full rounded-md border bg-background px-3 py-2.5 text-sm" placeholder="What does this free ticket include?"/></label>
        <label className={labelClass}>Quantity available<input required type="number" min="1" max="2147483647" step="1" value={values.quantity} onChange={event => updateValue('quantity', event.target.value)} className={inputClass}/></label>
        <div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Sales open (optional)<input type="datetime-local" value={values.salesStartAt} onChange={event => updateValue('salesStartAt', event.target.value)} className={inputClass}/></label><label className={labelClass}>Sales close (optional)<input type="datetime-local" value={values.salesEndAt} onChange={event => updateValue('salesEndAt', event.target.value)} className={inputClass}/></label></div>
        <p className="rounded-md bg-secondary px-3 py-2.5 text-sm text-muted-foreground">Free · INR ₹0. Ticket sales follow the event timezone ({event.timezone}).</p>
        <div className="flex flex-wrap justify-between gap-3 border-t pt-4">{editingId && <button type="button" disabled={busy !== ''} onClick={resetForm} className="text-sm font-semibold text-muted-foreground">Cancel edit</button>}<button type="submit" disabled={busy !== ''} className="ml-auto inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"><Save size={15}/>{busy === 'save' ? 'Saving…' : editingId ? 'Save changes' : 'Create category'}</button></div>
      </form></section>
    </div>
    <p className="text-xs leading-relaxed text-muted-foreground">Ticket quantity is reserved against event capacity. Organizer capacity edits and ticket allocation changes are serialized per event. Future registration transactions must also lock the event and atomically increase soldCount only while inventory remains.</p>
  </main>
}

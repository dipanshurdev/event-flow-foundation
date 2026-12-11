'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowLeft, ArrowUp, Eye, Mail, MapPin, Plus, Save, Trash2, Users } from 'lucide-react'
import { DEFAULT_PAGE_THEME, defaultSectionTitles, defaultSectionValues, landingSectionInputSchema, pageThemeSchema, type LandingSectionKind, type PageTheme } from '@/lib/landing-page-schema'
import { LandingPageView, type LandingEvent, type LandingPageSection } from './landing-page-view'

type BuilderSection = LandingPageSection & { title: string; type: string }
type BuilderEvent = LandingEvent & { id: string; status: string }
type BuilderPane = 'editor' | 'preview'

const kinds: { value: LandingSectionKind; label: string }[] = [
  { value: 'about', label: 'About' }, { value: 'schedule', label: 'Schedule' },
  { value: 'speakers', label: 'Speakers' }, { value: 'sponsors', label: 'Sponsors' },
  { value: 'venue', label: 'Venue' }, { value: 'faqs', label: 'FAQs' }, { value: 'contact', label: 'Contact' },
]
const inputClass = 'h-10 w-full rounded-md border bg-background px-3 text-sm'
const labelClass = 'flex flex-col gap-2 text-sm font-medium'

function record(value: unknown): Record<string, unknown> { return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {} }
function stringValue(value: unknown) { return typeof value === 'string' ? value : '' }
function sectionKind(section: BuilderSection): LandingSectionKind {
  const kind = record(section.content).kind
  return kinds.some(item => item.value === kind) ? kind as LandingSectionKind : 'about'
}
function sectionData(section: BuilderSection) { return record(record(section.content).data) }
function rows(data: Record<string, unknown>, key: string) { return Array.isArray(data[key]) ? (data[key] as Record<string, unknown>[]) : [] }
function newId() { return globalThis.crypto.randomUUID() }

function TextField({ label, value, onChange, multiline = false, type = 'text', placeholder }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; type?: string; placeholder?: string }) {
  return <label className={labelClass}>{label}{multiline ? <textarea rows={4} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} className="w-full rounded-md border bg-background px-3 py-2.5 text-sm"/> : <input type={type} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} className={inputClass}/>}</label>
}

function SectionContentEditor({ section, onContentChange }: { section: BuilderSection; onContentChange: (content: unknown) => void }) {
  const kind = sectionKind(section)
  const data = sectionData(section)
  const update = (next: Record<string, unknown>) => onContentChange({ version: 1, kind, data: next })
  const string = (key: string) => stringValue(data[key])

  if (kind === 'about') return <TextField label="About the event" multiline value={string('body')} onChange={body => update({ ...data, body })} placeholder="What should guests know about this event?"/>
  if (kind === 'venue') return <div className="grid gap-4"><TextField label="Address or venue" value={string('address')} onChange={address => update({ ...data, address })}/><TextField label="Venue details" multiline value={string('details')} onChange={details => update({ ...data, details })}/><TextField label="Map link" type="url" value={string('mapUrl')} onChange={mapUrl => update({ ...data, mapUrl })}/></div>
  if (kind === 'contact') return <div className="grid gap-4 sm:grid-cols-2"><TextField label="Contact email" type="email" value={string('email')} onChange={email => update({ ...data, email })}/><TextField label="Phone" type="tel" value={string('phone')} onChange={phone => update({ ...data, phone })}/><TextField label="Website" type="url" value={string('website')} onChange={website => update({ ...data, website })}/><div className="sm:col-span-2"><TextField label="Message" multiline value={string('message')} onChange={message => update({ ...data, message })}/></div></div>
  if (kind === 'schedule') {
    const items = rows(data, 'items')
    const setItems = (next: Record<string, unknown>[]) => update({ items: next })
    return <div className="flex flex-col gap-4">{items.map((item, index) => <div key={stringValue(item.id)} className="rounded-md border p-4"><div className="grid gap-3 sm:grid-cols-2"><TextField label="Time" value={stringValue(item.time)} onChange={time => setItems(items.map((row, i) => i === index ? { ...row, time } : row))}/><TextField label="Session title" value={stringValue(item.title)} onChange={title => setItems(items.map((row, i) => i === index ? { ...row, title } : row))}/><div className="sm:col-span-2"><TextField label="Description" multiline value={stringValue(item.description)} onChange={description => setItems(items.map((row, i) => i === index ? { ...row, description } : row))}/></div></div><button type="button" onClick={() => setItems(items.filter((_, i) => i !== index))} className="mt-3 text-xs font-semibold text-destructive">Remove schedule item</button></div>)}<button type="button" onClick={() => setItems([...items, { id: newId(), time: '', title: '', description: '' }])} className="self-start rounded-md border px-3 py-2 text-sm font-semibold text-primary"><Plus size={15} className="mr-1 inline"/>Add schedule item</button></div>
  }
  if (kind === 'faqs') {
    const items = rows(data, 'items')
    const setItems = (next: Record<string, unknown>[]) => update({ items: next })
    return <div className="flex flex-col gap-4">{items.map((item, index) => <div key={stringValue(item.id)} className="rounded-md border p-4"><div className="grid gap-3"><TextField label="Question" value={stringValue(item.question)} onChange={question => setItems(items.map((row, i) => i === index ? { ...row, question } : row))}/><TextField label="Answer" multiline value={stringValue(item.answer)} onChange={answer => setItems(items.map((row, i) => i === index ? { ...row, answer } : row))}/></div><button type="button" onClick={() => setItems(items.filter((_, i) => i !== index))} className="mt-3 text-xs font-semibold text-destructive">Remove question</button></div>)}<button type="button" onClick={() => setItems([...items, { id: newId(), question: '', answer: '' }])} className="self-start rounded-md border px-3 py-2 text-sm font-semibold text-primary"><Plus size={15} className="mr-1 inline"/>Add FAQ</button></div>
  }
  const items = rows(data, 'items')
  const setItems = (next: Record<string, unknown>[]) => update({ items: next })
  return <div className="flex flex-col gap-4">{items.map((item, index) => <div key={stringValue(item.id)} className="rounded-md border p-4"><div className="grid gap-3 sm:grid-cols-2"><TextField label={kind === 'speakers' ? 'Speaker name' : 'Sponsor name'} value={stringValue(item.name)} onChange={name => setItems(items.map((row, i) => i === index ? { ...row, name } : row))}/><TextField label={kind === 'speakers' ? 'Role or organization' : 'Sponsorship level'} value={stringValue(item.role)} onChange={role => setItems(items.map((row, i) => i === index ? { ...row, role } : row))}/><div className="sm:col-span-2"><TextField label="Description" multiline value={stringValue(item.description)} onChange={description => setItems(items.map((row, i) => i === index ? { ...row, description } : row))}/></div><TextField label="Image URL" type="url" value={stringValue(item.imageUrl)} onChange={imageUrl => setItems(items.map((row, i) => i === index ? { ...row, imageUrl } : row))}/><TextField label="Website or profile" type="url" value={stringValue(item.link)} onChange={link => setItems(items.map((row, i) => i === index ? { ...row, link } : row))}/></div><button type="button" onClick={() => setItems(items.filter((_, i) => i !== index))} className="mt-3 text-xs font-semibold text-destructive">Remove {kind === 'speakers' ? 'speaker' : 'sponsor'}</button></div>)}<button type="button" onClick={() => setItems([...items, { id: newId(), name: '', role: '', description: '', imageUrl: '', link: '' }])} className="self-start rounded-md border px-3 py-2 text-sm font-semibold text-primary"><Plus size={15} className="mr-1 inline"/>Add {kind === 'speakers' ? 'speaker' : 'sponsor'}</button></div>
}

export function LandingPageBuilder({ eventId }: { eventId: string }) {
  const [event, setEvent] = useState<BuilderEvent | null>(null)
  const [sections, setSections] = useState<BuilderSection[]>([])
  const [theme, setTheme] = useState<PageTheme>(DEFAULT_PAGE_THEME)
  const [newKind, setNewKind] = useState<LandingSectionKind>('about')
  const [pane, setPane] = useState<BuilderPane>('editor')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`/api/events/${eventId}/landing-page`, { cache: 'no-store' })
      const result = await response.json() as { event?: BuilderEvent; sections?: BuilderSection[]; theme?: PageTheme; error?: string }
      if (!response.ok || !result.event) throw new Error(result.error ?? 'We could not load this page builder.')
      setEvent(result.event)
      setSections(result.sections ?? [])
      const parsedTheme = pageThemeSchema.safeParse(result.theme)
      setTheme(parsedTheme.success ? parsedTheme.data : DEFAULT_PAGE_THEME)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not load this page builder.')
    } finally {
      setLoading(false)
    }
  }, [eventId])

  useEffect(() => { void load() }, [load])

  async function addSection() {
    setBusy('add')
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/events/${eventId}/sections`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: newKind, title: defaultSectionTitles[newKind], content: defaultSectionValues[newKind] }) })
      const result = await response.json() as { section?: BuilderSection; error?: string }
      if (!response.ok || !result.section) throw new Error(result.error ?? 'We could not add this section.')
      setSections(current => [...current, result.section!].sort((a, b) => a.sortOrder - b.sortOrder))
      setMessage(`${defaultSectionTitles[newKind]} section added.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not add this section.')
    } finally { setBusy('') }
  }

  async function saveSection(section: BuilderSection) {
    const kind = sectionKind(section)
    const parsed = landingSectionInputSchema.safeParse({ kind, title: section.title, content: section.content })
    if (!parsed.success) { setError('Check the required fields in this section.'); return }
    setBusy(section.id)
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/events/${eventId}/sections/${section.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(parsed.data) })
      const result = await response.json() as { section?: BuilderSection; error?: string }
      if (!response.ok || !result.section) throw new Error(result.error ?? 'We could not save this section.')
      setSections(current => current.map(item => item.id === section.id ? result.section! : item))
      setMessage(`${section.title} section saved.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not save this section.')
    } finally { setBusy('') }
  }

  async function removeSection(section: BuilderSection) {
    if (!window.confirm(`Remove the “${section.title}” section?`)) return
    setBusy(section.id)
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/events/${eventId}/sections/${section.id}`, { method: 'DELETE' })
      const result = await response.json() as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'We could not remove this section.')
      setSections(current => current.filter(item => item.id !== section.id))
      setMessage(`${section.title} section removed.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not remove this section.')
    } finally { setBusy('') }
  }

  async function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= sections.length) return
    const reordered = [...sections]
    ;[reordered[index], reordered[target]] = [reordered[target], reordered[index]]
    setBusy('order')
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/events/${eventId}/sections/order`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sectionIds: reordered.map(section => section.id) }) })
      const result = await response.json() as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'We could not save the section order.')
      setSections(reordered.map((section, position) => ({ ...section, sortOrder: (position + 1) * 100 })))
      setMessage('Section order saved.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not save the section order.')
    } finally { setBusy('') }
  }

  async function saveTheme() {
    setBusy('theme')
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/events/${eventId}/theme`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(theme) })
      const result = await response.json() as { error?: string }
      if (!response.ok) throw new Error(result.error ?? 'We could not save the page style.')
      setMessage('Page style saved.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not save the page style.')
    } finally { setBusy('') }
  }

  function updateSection(id: string, transform: (section: BuilderSection) => BuilderSection) {
    setSections(current => current.map(section => section.id === id ? transform(section) : section))
    setMessage('')
  }

  if (loading) return <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 lg:px-10"><p role="status" className="rounded-lg border bg-card p-8 text-sm text-muted-foreground">Loading landing page builder…</p></main>
  if (!event) return <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 lg:px-10"><p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">{error || 'This event could not be found.'}</p><Link href="/dashboard/events" className="mt-4 inline-block text-sm font-semibold text-primary">Back to events</Link></main>

  const editorPane = pane === 'editor'
  const previewEvent = { ...event, startsAt: event.startsAt, endsAt: event.endsAt }
  return <main className="mx-auto flex max-w-[1600px] flex-col gap-6 px-5 py-8 sm:px-8 lg:px-10 lg:py-10"><div className="flex flex-wrap items-end justify-between gap-4"><div><Link href={`/dashboard/events/${eventId}/edit`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft size={16}/> Back to event</Link><p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-primary">Landing page builder</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{event.title}</h1><p className="mt-2 text-sm text-muted-foreground">Edit the sections, then preview what guests will see.</p></div><Link href={`/events/${event.slug}`} target="_blank" className="inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2.5 text-sm font-semibold"><Eye size={16}/> Open public page</Link></div><div className="flex w-fit gap-2 rounded-lg border bg-card p-1 xl:hidden"><button type="button" aria-pressed={pane === 'editor'} onClick={() => setPane('editor')} className={`rounded-md px-3 py-2 text-sm font-semibold ${pane === 'editor' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>Editor</button><button type="button" aria-pressed={pane === 'preview'} onClick={() => setPane('preview')} className={`rounded-md px-3 py-2 text-sm font-semibold ${pane === 'preview' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>Preview</button></div>{error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}{message && <p role="status" className="rounded-md border border-primary/20 bg-primary/5 p-3 text-sm text-primary">{message}</p>}<div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(420px,0.95fr)]"><div className={editorPane ? 'flex flex-col gap-6' : 'hidden flex-col gap-6 xl:flex'}><section className="rounded-lg border bg-card p-5 sm:p-6"><div><h2 className="text-lg font-semibold">Page style</h2><p className="mt-1 text-sm text-muted-foreground">Choose a small set of colors and a readable font.</p></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className={labelClass}>Background color<input type="color" value={theme.background} onChange={e => setTheme(current => ({ ...current, background: e.target.value }))} className="h-10 w-full cursor-pointer rounded border bg-background p-1"/></label><label className={labelClass}>Text color<input type="color" value={theme.foreground} onChange={e => setTheme(current => ({ ...current, foreground: e.target.value }))} className="h-10 w-full cursor-pointer rounded border bg-background p-1"/></label><label className={labelClass}>Accent color<input type="color" value={theme.accent} onChange={e => setTheme(current => ({ ...current, accent: e.target.value }))} className="h-10 w-full cursor-pointer rounded border bg-background p-1"/></label><label className={labelClass}>Font<select value={theme.font} onChange={e => setTheme(current => ({ ...current, font: e.target.value as PageTheme['font'] }))} className={inputClass}><option value="sans">Sans serif</option><option value="serif">Serif</option><option value="mono">Monospace</option></select></label></div><button type="button" onClick={() => void saveTheme()} disabled={busy === 'theme'} className="mt-5 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"><Save size={15}/>{busy === 'theme' ? 'Saving…' : 'Save page style'}</button></section><section className="rounded-lg border bg-card p-5 sm:p-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-semibold">Page sections</h2><p className="mt-1 text-sm text-muted-foreground">Reorder sections with the arrow buttons.</p></div><span className="text-xs text-muted-foreground">{sections.length} sections</span></div><div className="mt-5 flex flex-col gap-4">{sections.map((section, index) => <article key={section.id} className="rounded-lg border bg-background p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">{kinds.find(item => item.value === sectionKind(section))?.label}</p><div className="flex items-center gap-1"><button type="button" disabled={index === 0 || busy !== ''} onClick={() => void moveSection(index, -1)} aria-label={`Move ${section.title} up`} className="rounded border p-2 text-muted-foreground disabled:opacity-35"><ArrowUp size={15}/></button><button type="button" disabled={index === sections.length - 1 || busy !== ''} onClick={() => void moveSection(index, 1)} aria-label={`Move ${section.title} down`} className="rounded border p-2 text-muted-foreground disabled:opacity-35"><ArrowDown size={15}/></button></div></div><div className="mt-4 flex flex-col gap-4"><TextField label="Section title" value={section.title} onChange={title => updateSection(section.id, item => ({ ...item, title }))}/><SectionContentEditor section={section} onContentChange={content => updateSection(section.id, item => ({ ...item, content }))}/></div><div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4"><button type="button" onClick={() => void removeSection(section)} disabled={busy !== ''} className="inline-flex items-center gap-2 text-sm font-medium text-destructive disabled:opacity-50"><Trash2 size={15}/>Remove</button><button type="button" onClick={() => void saveSection(section)} disabled={busy !== ''} className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"><Save size={14}/>{busy === section.id ? 'Saving…' : 'Save section'}</button></div></article>)}{sections.length === 0 && <div className="rounded-md border border-dashed p-8 text-center"><p className="font-semibold">No sections yet</p><p className="mt-2 text-sm text-muted-foreground">Add an About, Schedule, Speakers, Sponsors, Venue, FAQs or Contact section.</p></div>}</div><div className="mt-5 flex flex-col gap-3 sm:flex-row"><select aria-label="Section type" value={newKind} onChange={e => setNewKind(e.target.value as LandingSectionKind)} className={inputClass}>{kinds.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select><button type="button" onClick={() => void addSection()} disabled={busy !== ''} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold text-primary disabled:opacity-60"><Plus size={16}/>{busy === 'add' ? 'Adding…' : 'Add section'}</button></div></section><section className="rounded-lg border bg-card p-5 text-sm text-muted-foreground"><div className="flex items-center gap-2 font-semibold text-foreground"><Mail size={16}/>Public page visibility</div><p className="mt-2">Only events with Published status appear at their public URL. Draft pages remain private.</p></section></div><section aria-label="Landing page preview" className={pane === 'preview' ? 'min-w-0' : 'hidden min-w-0 xl:block'}><div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">Live preview</h2><span className="text-xs text-muted-foreground">Preview updates as you edit</span></div><div className="overflow-hidden rounded-xl border bg-background shadow-sm"><LandingPageView event={previewEvent} sections={sections} theme={theme}/></div></section></div></main>
}

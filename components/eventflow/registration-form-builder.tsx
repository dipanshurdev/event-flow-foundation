'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowLeft, ArrowUp, Eye, Plus, Save, Trash2 } from 'lucide-react'
import { choiceFieldTypes, registrationFieldInputSchema, registrationFieldTypes, type RegistrationFieldInput, type RegistrationFormFieldType } from '@/lib/registration-field-schema'
import { RegistrationFormView } from '@/components/eventflow/registration-form-view'

type BuilderField = RegistrationFieldInput & { id: string; sortOrder: number }
type BuilderEvent = { title: string; slug: string; status: 'DRAFT' | 'PUBLISHED' }
type ApiResponse = { event?: BuilderEvent; fields?: BuilderField[]; field?: BuilderField; error?: string }

const fieldLabels: Record<RegistrationFormFieldType, string> = {
  SHORT_TEXT: 'Short text', LONG_TEXT: 'Long text', EMAIL: 'Email', PHONE: 'Phone',
  NUMBER: 'Number', DROPDOWN: 'Dropdown', RADIO: 'Radio buttons', CHECKBOX: 'Checkboxes', DATE: 'Date',
}
const inputClass = 'h-10 w-full rounded-md border bg-background px-3 text-sm'
const labelClass = 'flex flex-col gap-2 text-sm font-medium'

function isChoiceField(type: RegistrationFormFieldType) {
  return (choiceFieldTypes as readonly string[]).includes(type)
}

export function RegistrationFormBuilder({ eventId }: { eventId: string }) {
  const [event, setEvent] = useState<BuilderEvent | null>(null)
  const [fields, setFields] = useState<BuilderField[]>([])
  const [newType, setNewType] = useState<RegistrationFormFieldType>('SHORT_TEXT')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`/api/events/${eventId}/registration-fields`, { cache: 'no-store' })
      const result = await response.json() as ApiResponse
      if (!response.ok || !result.event) throw new Error(result.error ?? 'We could not load this registration form.')
      setEvent(result.event)
      setFields(result.fields ?? [])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not load this registration form.')
    } finally {
      setLoading(false)
    }
  }, [eventId])

  useEffect(() => { void load() }, [load])

  async function addField() {
    setBusy('add')
    setError('')
    setMessage('')
    const choiceType = isChoiceField(newType)
    const payload: RegistrationFieldInput = {
      type: newType,
      label: `Question ${fields.length + 1}`,
      description: '',
      required: false,
      placeholder: '',
      choices: choiceType ? ['Option 1'] : [],
    }
    try {
      const response = await fetch(`/api/events/${eventId}/registration-fields`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      })
      const result = await response.json() as ApiResponse
      if (!response.ok || !result.field) throw new Error(result.error ?? 'We could not add this field.')
      setFields(current => [...current, result.field!])
      setMessage('Field added. Edit its details and save your changes.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not add this field.')
    } finally {
      setBusy('')
    }
  }

  async function saveField(field: BuilderField) {
    const parsed = registrationFieldInputSchema.safeParse({
      type: field.type, label: field.label, description: field.description, required: field.required,
      placeholder: field.placeholder, choices: field.choices,
    })
    if (!parsed.success) {
      setError('Check the field label and make sure choice fields have unique, non-empty options.')
      setMessage('')
      return
    }
    setBusy(field.id)
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/events/${eventId}/registration-fields/${field.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(parsed.data),
      })
      const result = await response.json() as ApiResponse
      if (!response.ok || !result.field) throw new Error(result.error ?? 'We could not save this field.')
      setFields(current => current.map(item => item.id === field.id ? result.field! : item))
      setMessage('Field saved.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not save this field.')
    } finally {
      setBusy('')
    }
  }

  async function deleteField(field: BuilderField) {
    setBusy(field.id)
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/events/${eventId}/registration-fields/${field.id}`, { method: 'DELETE' })
      const result = await response.json() as ApiResponse
      if (!response.ok) throw new Error(result.error ?? 'We could not delete this field.')
      setFields(current => current.filter(item => item.id !== field.id).map((item, index) => ({ ...item, sortOrder: (index + 1) * 100 })))
      setMessage('Field deleted.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not delete this field.')
    } finally {
      setBusy('')
    }
  }

  async function moveField(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= fields.length || busy) return
    const reordered = [...fields]
    ;[reordered[index], reordered[target]] = [reordered[target], reordered[index]]
    setBusy('order')
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/events/${eventId}/registration-fields/order`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fieldIds: reordered.map(field => field.id) }),
      })
      const result = await response.json() as ApiResponse
      if (!response.ok) throw new Error(result.error ?? 'We could not save the field order.')
      setFields(reordered.map((field, position) => ({ ...field, sortOrder: (position + 1) * 100 })))
      setMessage('Field order saved.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not save the field order.')
    } finally {
      setBusy('')
    }
  }

  function updateField(id: string, update: (field: BuilderField) => BuilderField) {
    setFields(current => current.map(field => field.id === id ? update(field) : field))
    setMessage('')
  }

  if (loading) return <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10"><p role="status" className="rounded-lg border bg-card p-8 text-sm text-muted-foreground">Loading registration form…</p></main>
  if (!event) return <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10"><p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">{error || 'This event could not be found.'}</p><Link href="/dashboard/events" className="mt-4 inline-block text-sm font-semibold text-primary">Back to events</Link></main>

  return <main className="mx-auto flex max-w-[1600px] flex-col gap-6 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><Link href={`/dashboard/events/${eventId}/edit`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft size={16}/>Back to event</Link><p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-primary">Registration form builder</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{event.title}</h1><p className="mt-2 text-sm text-muted-foreground">Add the questions visitors will see on the public event page.</p></div><div className="flex flex-wrap gap-3">{event.status === 'PUBLISHED' && <Link href={`/events/${event.slug}`} target="_blank" className="inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2.5 text-sm font-semibold"><Eye size={16}/>Open public page</Link>}<Link href={`/dashboard/events/${eventId}/landing-page`} className="inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2.5 text-sm font-semibold">Page builder</Link></div></div>
    {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
    {message && <p role="status" className="rounded-md border border-primary/20 bg-primary/5 p-3 text-sm text-primary">{message}</p>}
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.8fr)]">
      <section className="rounded-lg border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-semibold">Form fields</h2><p className="mt-1 text-sm text-muted-foreground">Use the arrows to change the saved display order.</p></div><span className="text-xs text-muted-foreground">{fields.length} of 40 fields</span></div>
        <div className="mt-5 flex flex-col gap-4">
          {fields.map((field, index) => <article key={field.id} className="rounded-lg border bg-background p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">{fieldLabels[field.type]}</p><div className="flex items-center gap-1"><button type="button" disabled={index === 0 || busy !== ''} onClick={() => void moveField(index, -1)} aria-label={`Move ${field.label} up`} className="rounded border p-2 text-muted-foreground disabled:opacity-35"><ArrowUp size={15}/></button><button type="button" disabled={index === fields.length - 1 || busy !== ''} onClick={() => void moveField(index, 1)} aria-label={`Move ${field.label} down`} className="rounded border p-2 text-muted-foreground disabled:opacity-35"><ArrowDown size={15}/></button></div></div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>Field type<select value={field.type} onChange={event => updateField(field.id, current => { const type = event.target.value as RegistrationFormFieldType; return { ...current, type, choices: isChoiceField(type) ? current.choices.length ? current.choices : ['Option 1'] : [] } })} className={inputClass}>{registrationFieldTypes.map(type => <option key={type} value={type}>{fieldLabels[type]}</option>)}</select></label>
              <label className={labelClass}>Field label<input value={field.label} maxLength={120} onChange={event => updateField(field.id, current => ({ ...current, label: event.target.value }))} className={inputClass}/></label>
              <label className={labelClass}>Help text (optional)<input value={field.description} maxLength={500} onChange={event => updateField(field.id, current => ({ ...current, description: event.target.value }))} className={inputClass}/></label>
              <label className={labelClass}>Placeholder (optional)<input value={field.placeholder} maxLength={120} disabled={isChoiceField(field.type) || field.type === 'LONG_TEXT' || field.type === 'DATE'} onChange={event => updateField(field.id, current => ({ ...current, placeholder: event.target.value }))} className={inputClass}/></label>
            </div>
            <label className="mt-4 inline-flex min-h-10 items-center gap-3 text-sm font-medium"><input type="checkbox" checked={field.required} onChange={event => updateField(field.id, current => ({ ...current, required: event.target.checked }))} className="size-4 accent-primary"/>Required field</label>
            {isChoiceField(field.type) && <fieldset className="mt-4 rounded-md border p-3"><legend className="px-1 text-sm font-semibold">Options</legend><div className="flex flex-col gap-2">{field.choices.map((choice, optionIndex) => <div key={`${field.id}-${optionIndex}`} className="flex gap-2"><label className="sr-only" htmlFor={`${field.id}-option-${optionIndex}`}>Option {optionIndex + 1}</label><input id={`${field.id}-option-${optionIndex}`} value={choice} maxLength={120} onChange={event => updateField(field.id, current => ({ ...current, choices: current.choices.map((item, position) => position === optionIndex ? event.target.value : item) }))} className={inputClass}/><button type="button" disabled={field.choices.length <= 1} onClick={() => updateField(field.id, current => ({ ...current, choices: current.choices.filter((_, position) => position !== optionIndex) }))} aria-label={`Remove option ${optionIndex + 1}`} className="rounded border px-3 text-sm text-destructive disabled:opacity-40">Remove</button></div>)}<button type="button" disabled={field.choices.length >= 30} onClick={() => updateField(field.id, current => ({ ...current, choices: [...current.choices, `Option ${current.choices.length + 1}`] }))} className="self-start rounded-md border px-3 py-2 text-sm font-semibold text-primary disabled:opacity-50"><Plus size={15} className="mr-1 inline"/>Add option</button></div></fieldset>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4"><button type="button" disabled={busy !== ''} onClick={() => void deleteField(field)} className="inline-flex items-center gap-2 text-sm font-medium text-destructive disabled:opacity-50"><Trash2 size={15}/>Delete field</button><button type="button" disabled={busy !== ''} onClick={() => void saveField(field)} className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"><Save size={14}/>{busy === field.id ? 'Saving…' : 'Save field'}</button></div>
          </article>)}
          {fields.length === 0 && <div className="rounded-md border border-dashed p-8 text-center"><h3 className="font-semibold">No registration fields yet</h3><p className="mt-2 text-sm text-muted-foreground">Add the first question visitors should answer.</p></div>}
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row"><label className="sr-only" htmlFor="new-field-type">New field type</label><select id="new-field-type" value={newType} onChange={event => setNewType(event.target.value as RegistrationFormFieldType)} className={inputClass}>{registrationFieldTypes.map(type => <option key={type} value={type}>{fieldLabels[type]}</option>)}</select><button type="button" disabled={busy !== '' || fields.length >= 40} onClick={() => void addField()} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold text-primary disabled:opacity-60"><Plus size={16}/>{busy === 'add' ? 'Adding…' : 'Add field'}</button></div>
      </section>
      <section aria-label="Registration form preview" className="rounded-lg border bg-card p-3 sm:p-4"><div className="mb-3 flex items-center justify-between px-2"><h2 className="text-sm font-semibold">Live preview</h2><span className="text-xs text-muted-foreground">Updates while you edit</span></div><div className="overflow-hidden rounded-xl border bg-white"><RegistrationFormView fields={fields.map(({ id: _id, sortOrder: _sortOrder, ...field }) => field)} previewOnly/></div></section>
    </div>
  </main>
}

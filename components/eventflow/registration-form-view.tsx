import type { RegistrationFormField } from '@/lib/registration-field-schema'

const controlClass = 'min-h-11 w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--event-accent)]'

function HelpText({ field, id }: { field: RegistrationFormField; id: string }) {
  return field.description ? <p id={id} className="mt-1.5 text-sm leading-6 opacity-70">{field.description}</p> : null
}

function RequiredMark({ required }: { required: boolean }) {
  return required ? <span className="ml-2 text-xs font-medium opacity-70">(required)</span> : null
}

export function RegistrationFormView({ fields, previewOnly = false }: { fields: RegistrationFormField[]; previewOnly?: boolean }) {
  return <section id="registration" aria-labelledby="registration-title" className="mt-6 rounded-2xl border border-black/10 bg-white/70 p-6 sm:p-8">
    <h2 id="registration-title" className="text-2xl font-semibold tracking-tight">Registration</h2>
    {previewOnly && <p className="mt-2 text-sm opacity-70">Live preview. Visitor submissions are not enabled yet.</p>}
    {!fields.length ? <p className="mt-4 rounded-lg border border-dashed border-black/20 p-5 text-sm opacity-70">The organizer has not configured any registration fields yet.</p> : <div className="mt-6 flex flex-col gap-5">
      {fields.map((field, index) => {
        const inputId = `registration-field-${index + 1}`
        const helpId = `${inputId}-help`
        const describedBy = field.description ? helpId : undefined
        return <div key={`${field.type}-${index}`} className="flex flex-col gap-1">
          {field.type === 'CHECKBOX' ? <fieldset aria-describedby={describedBy} aria-required={field.required || undefined}>
            <legend className="font-semibold">{field.label}<RequiredMark required={field.required}/></legend>
            <HelpText field={field} id={helpId}/>
            <div className="mt-3 flex flex-col gap-2">{field.choices.map((choice, choiceIndex) => <label key={`${choice}-${choiceIndex}`} className="flex min-h-10 items-center gap-3 text-sm">
              <input type="checkbox" name={`registration-field-${index + 1}`} value={choice} className="size-4 accent-[var(--event-accent)]"/>{choice}
            </label>)}</div>
          </fieldset> : field.type === 'RADIO' ? <fieldset aria-describedby={describedBy} aria-required={field.required || undefined}>
            <legend className="font-semibold">{field.label}<RequiredMark required={field.required}/></legend>
            <HelpText field={field} id={helpId}/>
            <div className="mt-3 flex flex-col gap-2">{field.choices.map((choice, choiceIndex) => <label key={`${choice}-${choiceIndex}`} className="flex min-h-10 items-center gap-3 text-sm">
              <input type="radio" name={`registration-field-${index + 1}`} value={choice} required={field.required && choiceIndex === 0} className="size-4 accent-[var(--event-accent)]"/>{choice}
            </label>)}</div>
          </fieldset> : <>
            <label htmlFor={inputId} className="font-semibold">{field.label}<RequiredMark required={field.required}/></label>
            <HelpText field={field} id={helpId}/>
            {field.type === 'LONG_TEXT' ? <textarea id={inputId} name={`registration-field-${index + 1}`} required={field.required} placeholder={field.placeholder} aria-describedby={describedBy} rows={4} className={`${controlClass} mt-2 resize-y`}/>
              : field.type === 'DROPDOWN' ? <select id={inputId} name={`registration-field-${index + 1}`} required={field.required} aria-describedby={describedBy} defaultValue="" className={`${controlClass} mt-2`}>
                <option value="" disabled>{field.placeholder || 'Choose an option'}</option>
                {field.choices.map((choice, choiceIndex) => <option key={`${choice}-${choiceIndex}`} value={choice}>{choice}</option>)}
              </select>
              : <input id={inputId} name={`registration-field-${index + 1}`} required={field.required} placeholder={field.placeholder} aria-describedby={describedBy} type={{ SHORT_TEXT: 'text', EMAIL: 'email', PHONE: 'tel', NUMBER: 'number', DATE: 'date' }[field.type] ?? 'text'} className={`${controlClass} mt-2`}/>}
          </>}
        </div>
      })}
    </div>}
    {!previewOnly && <p className="mt-5 border-t border-black/10 pt-4 text-sm opacity-70">Registration submissions are not enabled yet.</p>}
  </section>
}

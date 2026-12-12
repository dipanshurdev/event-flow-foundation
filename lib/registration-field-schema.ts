import { z } from 'zod'

export const registrationFieldTypes = [
  'SHORT_TEXT', 'LONG_TEXT', 'EMAIL', 'PHONE', 'NUMBER', 'DROPDOWN', 'RADIO', 'CHECKBOX', 'DATE',
] as const

export const choiceFieldTypes = ['DROPDOWN', 'RADIO', 'CHECKBOX'] as const
export type RegistrationFormFieldType = typeof registrationFieldTypes[number]

const choice = z.string().trim().min(1, 'Options cannot be empty.').max(120)

export const registrationFieldInputSchema = z.object({
  type: z.enum(registrationFieldTypes),
  label: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).default(''),
  required: z.boolean().default(false),
  placeholder: z.string().trim().max(120).default(''),
  choices: z.array(choice).max(30).default([]),
}).strict().superRefine((field, context) => {
  const usesChoices = (choiceFieldTypes as readonly string[]).includes(field.type)
  if (usesChoices && field.choices.length === 0) {
    context.addIssue({ code: 'custom', path: ['choices'], message: 'Add at least one option for this field type.' })
  }
  if (!usesChoices && field.choices.length > 0) {
    context.addIssue({ code: 'custom', path: ['choices'], message: 'Options are only supported for choice fields.' })
  }
  const normalized = field.choices.map(item => item.toLocaleLowerCase('en-US'))
  if (new Set(normalized).size !== normalized.length) {
    context.addIssue({ code: 'custom', path: ['choices'], message: 'Options must be unique.' })
  }
})

export type RegistrationFieldInput = z.infer<typeof registrationFieldInputSchema>

export const registrationFieldOptionsSchema = z.object({
  version: z.literal(1),
  placeholder: z.string().max(120),
  choices: z.array(z.string().min(1).max(120)).max(30),
}).strict()

export type RegistrationFieldOptions = z.infer<typeof registrationFieldOptionsSchema>

export const registrationFormFieldSchema = z.object({
  label: z.string().min(1).max(120),
  description: z.string().max(500),
  type: z.enum(registrationFieldTypes),
  required: z.boolean(),
  placeholder: z.string().max(120),
  choices: z.array(z.string().min(1).max(120)).max(30),
})

export type RegistrationFormField = z.infer<typeof registrationFormFieldSchema>

// The current database enum predates the builder labels. Keep the storage
// vocabulary stable and translate it at the application boundary.
export const databaseTypeByFormType: Record<RegistrationFormFieldType, string> = {
  SHORT_TEXT: 'TEXT',
  LONG_TEXT: 'TEXTAREA',
  EMAIL: 'EMAIL',
  PHONE: 'PHONE',
  NUMBER: 'NUMBER',
  DROPDOWN: 'SELECT',
  RADIO: 'RADIO',
  CHECKBOX: 'MULTISELECT',
  DATE: 'DATE',
}

const formTypeByDatabaseType: Record<string, RegistrationFormFieldType> = {
  TEXT: 'SHORT_TEXT',
  TEXTAREA: 'LONG_TEXT',
  EMAIL: 'EMAIL',
  PHONE: 'PHONE',
  NUMBER: 'NUMBER',
  SELECT: 'DROPDOWN',
  RADIO: 'RADIO',
  MULTISELECT: 'CHECKBOX',
  CHECKBOX: 'CHECKBOX',
  DATE: 'DATE',
}

export function formTypeFromDatabase(type: string): RegistrationFormFieldType | null {
  return formTypeByDatabaseType[type] ?? null
}

export function optionsDocument(input: RegistrationFieldInput): RegistrationFieldOptions {
  return {
    version: 1,
    placeholder: input.placeholder,
    choices: input.choices,
  }
}

export function editorFieldFromDatabase(field: {
  id: string
  label: string
  description: string | null
  type: string
  required: boolean
  options: unknown
  sortOrder: number
}) {
  const type = formTypeFromDatabase(field.type)
  if (!type) return null
  const options = registrationFieldOptionsSchema.safeParse(field.options)
  const value = options.success ? options.data : { version: 1 as const, placeholder: '', choices: [] }
  return {
    id: field.id,
    label: field.label,
    description: field.description ?? '',
    type,
    required: field.required,
    placeholder: value.placeholder,
    choices: value.choices,
    sortOrder: field.sortOrder,
  }
}

export function publicFieldFromDatabase(field: {
  label: string
  description: string | null
  type: string
  required: boolean
  options: unknown
}): RegistrationFormField | null {
  const type = formTypeFromDatabase(field.type)
  if (!type) return null
  const parsedOptions = registrationFieldOptionsSchema.safeParse(field.options)
  const options = parsedOptions.success ? parsedOptions.data : { version: 1 as const, placeholder: '', choices: [] }
  const formField = {
    label: field.label,
    description: field.description ?? '',
    type,
    required: field.required,
    placeholder: options.placeholder,
    choices: options.choices,
  }
  const parsed = registrationFormFieldSchema.safeParse(formField)
  if (!parsed.success) return null
  if ((choiceFieldTypes as readonly string[]).includes(type) && parsed.data.choices.length === 0) return null
  return parsed.data
}

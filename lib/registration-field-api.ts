import 'server-only'

import { Prisma, RegistrationFieldType } from '@/generated/prisma/client'
import { databaseTypeByFormType, optionsDocument, type RegistrationFieldInput } from '@/lib/registration-field-schema'

export function registrationFieldWriteData(input: RegistrationFieldInput) {
  return {
    label: input.label,
    description: input.description || null,
    type: databaseTypeByFormType[input.type] as RegistrationFieldType,
    required: input.required,
    options: optionsDocument(input) as Prisma.InputJsonValue,
  }
}

export function registrationFieldKey() {
  return `field_${crypto.randomUUID().replaceAll('-', '')}`
}

import { RegistrationFormBuilder } from '@/components/eventflow/registration-form-builder'

export default async function RegistrationFormBuilderPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params
  return <RegistrationFormBuilder eventId={eventId}/>
}

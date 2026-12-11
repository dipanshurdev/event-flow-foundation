import { EventForm } from '@/components/eventflow/event-form'

export default async function EditEventPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params
  return <EventForm eventId={eventId} />
}

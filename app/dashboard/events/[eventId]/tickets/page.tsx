import { TicketCategoryManager } from '@/components/eventflow/ticket-category-manager'

export default async function TicketCategoriesPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params
  return <TicketCategoryManager eventId={eventId}/>
}

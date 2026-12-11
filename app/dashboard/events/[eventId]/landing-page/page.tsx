import { LandingPageBuilder } from '@/components/eventflow/landing-page-builder'

export default async function LandingPageBuilderRoute({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params
  return <LandingPageBuilder eventId={eventId}/>
}

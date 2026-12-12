import { notFound } from 'next/navigation'
import { DEFAULT_PAGE_THEME, PAGE_THEME_TITLE, pageThemeSchema } from '@/lib/landing-page-schema'
import { prisma } from '@/lib/prisma'
import { LandingPageView } from '@/components/eventflow/landing-page-view'
import { publicFieldFromDatabase, type RegistrationFormField } from '@/lib/registration-field-schema'

export const dynamic = 'force-dynamic'

export default async function PublicEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (slug.length > 120) notFound()

  const event = await prisma.event.findFirst({
    where: { slug, status: 'PUBLISHED' },
    select: {
      title: true,
      slug: true,
      description: true,
      category: true,
      banner: true,
      logo: true,
      venue: true,
      eventMode: true,
      startsAt: true,
      endsAt: true,
      timezone: true,
      sections: {
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        select: { id: true, title: true, content: true, sortOrder: true },
      },
      registrationFields: {
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
        select: { label: true, description: true, type: true, required: true, options: true },
      },
    },
  })
  if (!event) notFound()

  const themeSection = event.sections.find(section => section.title === PAGE_THEME_TITLE)
  const content = themeSection?.content && typeof themeSection.content === 'object' && !Array.isArray(themeSection.content)
    ? (themeSection.content as { data?: unknown }).data
    : null
  const parsedTheme = pageThemeSchema.safeParse(content)
  const sections = event.sections.filter(section => section.title !== PAGE_THEME_TITLE)

  const registrationFields = event.registrationFields.map(publicFieldFromDatabase).filter((field): field is RegistrationFormField => field !== null)
  return <LandingPageView event={event} sections={sections} theme={parsedTheme.success ? parsedTheme.data : DEFAULT_PAGE_THEME} registrationFields={registrationFields}/>
}

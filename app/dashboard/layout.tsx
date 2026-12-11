import { DashboardShell } from '@/components/eventflow/dashboard-shell'
import { requireOrganizationSession } from '@/lib/auth'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireOrganizationSession()
  return <DashboardShell organizationName={session.organization.name}>{children}</DashboardShell>
}

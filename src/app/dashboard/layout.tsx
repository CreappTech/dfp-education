import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/dal"
import { getScopeNames } from "@/lib/dal/memberships"
import { DashboardShell } from "@/components/dashboard/shell"
import { PendienteAsignacion } from "@/components/usuarios/pendiente-asignacion"

export const metadata = {
  title: "Dashboard",
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/login")
  }

  // Users with pendiente assignment see the pending screen instead of the dashboard
  if (user.isPendingAssignment) {
    return <PendienteAsignacion fullName={user.fullName} />
  }

  const contextLabels = await getScopeNames(user.memberships)

  return (
    <DashboardShell user={user} contextLabels={contextLabels}>
      {children}
    </DashboardShell>
  )
}
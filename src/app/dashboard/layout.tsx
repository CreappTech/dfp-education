import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/dal"
import { getScopeNames } from "@/lib/dal/memberships"
import { DashboardShell } from "@/components/dashboard/shell"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/login")
  }

  const contextLabels = await getScopeNames(user.memberships)

  return (
    <DashboardShell user={user} contextLabels={contextLabels}>
      {children}
    </DashboardShell>
  )
}
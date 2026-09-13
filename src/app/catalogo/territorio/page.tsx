import { redirect } from "next/navigation"
import { getCurrentUser, getTerritorioTableData } from "@/lib/dal"
import { hasFullAccess } from "@/types/database"
import { TerritorioTable } from "@/components/catalogos/territorio-table"

export const metadata = { title: "Territorio" }

export default async function CatalogoTerritorioPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  if (!hasFullAccess(user.role)) redirect("/dashboard")

  const data = await getTerritorioTableData()

  return (
    <div className="mx-auto w-full max-w-6xl">
      <TerritorioTable data={data} />
    </div>
  )
}
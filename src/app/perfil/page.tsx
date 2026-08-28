import { redirect } from "next/navigation"
import { getCurrentUser, getPerfilData } from "@/lib/dal"
import { PerfilContent } from "@/components/perfil/perfil-content"

export const metadata = { title: "Mi Perfil" }

export default async function PerfilPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  let data = null
  let loadError: string | null = null
  try {
    data = await getPerfilData()
  } catch (e) {
    console.error("getPerfilData failed:", e)
    loadError = "No se pudo cargar la información del perfil. Intenta de nuevo."
  }

  return (
    <div className="mx-auto w-full max-w-4xl">
      <PerfilContent data={data} loadError={loadError} />
    </div>
  )
}
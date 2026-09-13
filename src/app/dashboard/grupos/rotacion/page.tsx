import { redirect } from "next/navigation"

export const metadata = {
  title: "Planeación de clases",
}

export default function RotacionPage() {
  redirect("/dashboard/planeacion")
}
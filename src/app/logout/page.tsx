import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

export const metadata = {
  title: "Sesión cerrada",
}

export default function LogoutPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="space-y-2">
          <div className="mx-auto bg-muted p-4 rounded-full w-16 h-16 flex items-center justify-center mb-2">
            <Image
              src="/brand/logo-dfp.png"
              alt="Logo DFP"
              width={40}
              height={40}
              className="object-contain"
            />
          </div>
          <CardTitle className="text-2xl font-bold">Sesión Cerrada</CardTitle>
          <CardDescription className="text-base">
            Ha cerrado su sesión de forma segura.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground text-sm">
            Para continuar navegando, por favor inicie sesión nuevamente.
          </p>
          <div className="flex flex-col gap-2">
            <Button asChild className="w-full">
              <Link href="/login">Iniciar Sesión</Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/">Volver al Inicio</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

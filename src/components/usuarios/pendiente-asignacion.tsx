"use client"

import Image from "next/image"
import { Clock, LogOut } from "lucide-react"
import { logoutAction } from "@/lib/auth"
import { Button } from "@/components/ui/button"

interface PendienteAsignacionProps {
  fullName: string
}

export function PendienteAsignacion({ fullName }: PendienteAsignacionProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="w-full max-w-md text-center">
        <div className="mb-6 flex justify-center">
          <Image
            src="/brand/logo-dfp.png"
            alt="Logo DFP"
            width={56}
            height={56}
            className="object-contain"
          />
        </div>

        <div className="mb-4 flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100">
            <Clock className="h-7 w-7 text-amber-600" />
          </div>
        </div>

        <h1 className="mb-2 text-xl font-bold text-foreground">
          Cuenta pendiente de asignación
        </h1>

        <p className="mb-1 text-sm text-muted-foreground">
          Hola <strong className="text-foreground">{fullName}</strong>,
        </p>

        <p className="mb-6 text-sm text-muted-foreground">
          Tu cuenta fue creada exitosamente. Un administrador debe asignarte a un
          programa y sede antes de que puedas acceder al sistema.
        </p>

        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm text-amber-800">
            <strong>¿Qué sigue?</strong>
            <br />
            Un Coordinador General te asignará a un programa específico. Una vez
            completada la asignación, podrás iniciar sesión y acceder a todas las
            funcionalidades del sistema.
          </p>
        </div>

        <form action={logoutAction}>
          <Button type="submit" variant="outline" className="gap-2">
            <LogOut className="h-4 w-4" />
            Cerrar Sesión
          </Button>
        </form>
      </div>
    </div>
  )
}

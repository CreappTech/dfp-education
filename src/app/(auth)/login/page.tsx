"use client"

import { Suspense, useState, useTransition } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import { Mail, Lock, Loader2, Eye, EyeOff } from "lucide-react"

import { loginAction } from "@/lib/auth"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

const loginSchema = z.object({
  usuario: z.string().min(1, "El usuario es requerido"),
  contrasena: z.string().min(1, "La contraseña es requerida"),
})

type LoginFormData = z.infer<typeof loginSchema>

function getSafeRedirect(value: string | null): string {
  if (
    value &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\") &&
    !/^[a-z][a-z0-9+.-]*:/i.test(value)
  ) {
    return value
  }
  return "/dashboard"
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = getSafeRedirect(searchParams.get("redirectTo"))

  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPending, startTransition] = useTransition()

  const isLoading = isSubmitting || isPending

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  async function onSubmit(data: LoginFormData) {
    setError(null)

    try {
      setIsSubmitting(true)
      const result = await loginAction(data)

      if (!result.ok) {
        setError(result.error)
        return
      }

      startTransition(() => {
        router.replace(redirectTo)
        router.refresh()
      })
    } catch {
      setError("Ocurrió un error inesperado. Por favor intente de nuevo.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <div className="flex flex-col items-center mb-8 md:hidden">
        <Image
          src="/brand/logo-dfp.png"
          alt="Logo DFP"
          width={80}
          height={80}
          className="object-contain mb-4"
          priority
        />
      </div>

      <div className="w-full max-w-[300px] mx-auto md:hidden mb-6">
        <div className="flex items-center gap-3">
          <div className="h-[1px] flex-1 bg-border" />
          <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
            DFP
          </span>
          <div className="h-[1px] flex-1 bg-border" />
        </div>
      </div>

      <div className="w-full max-w-[300px] space-y-7">
        <div className="flex flex-col items-center space-y-2">
          <Image
            src="/brand/logo-dfp.png"
            alt="Logo DFP"
            width={64}
            height={64}
            className="object-contain hidden md:block"
            priority
          />
          <h1 className="text-lg font-semibold tracking-tight text-primary-dark">
            Inicio de Sesión
          </h1>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {error && (
            <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg text-center">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-primary shrink-0" strokeWidth={2} />
              <label htmlFor="usuario" className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Correo Electrónico
              </label>
            </div>
            <Input
              id="usuario"
              type="text"
              autoCapitalize="none"
              autoComplete="username"
              disabled={isLoading}
              placeholder="usuario@dfp.edu.co"
              className="bg-white"
              {...register("usuario")}
            />
            {errors.usuario && (
              <p className="text-xs text-destructive mt-1">{errors.usuario.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <Lock className="h-4 w-4 text-primary shrink-0" strokeWidth={2} />
              <label htmlFor="contrasena" className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Contraseña
              </label>
            </div>
            <div className="relative">
              <Input
                id="contrasena"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                disabled={isLoading}
                placeholder="••••••••"
                className="pr-10"
                {...register("contrasena")}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-0 top-1/2 h-8 w-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                tabIndex={-1}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
            {errors.contrasena && (
              <p className="text-xs text-destructive mt-1">{errors.contrasena.message}</p>
            )}
          </div>

          <div className="text-center">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors duration-200"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </div>

          <div className="flex justify-center pt-1">
            <Button
              type="submit"
              disabled={isLoading}
              size="lg"
              className="px-10"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Iniciando sesión...
                </>
              ) : (
                "Iniciar Sesión"
              )}
            </Button>
          </div>
        </form>
      </div>
    </>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}

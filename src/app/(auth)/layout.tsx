import Image from "next/image"

export const metadata = {
  title: "Iniciar sesión",
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 md:p-8 bg-gradient-to-br from-auth-gradient-start via-auth-gradient-mid to-auth-gradient-end relative overflow-hidden">
      <div className="absolute inset-0 opacity-10">
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-white/5 blur-3xl" />
      <div className="absolute bottom-[-15%] left-[-10%] w-[600px] h-[600px] rounded-full bg-white/5 blur-3xl" />

      <div className="relative z-10 w-full max-w-[960px] bg-card rounded-[24px] md:rounded-[40px] shadow-[0_20px_60px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col md:flex-row min-h-[500px] md:min-h-[580px]">
        <div className="hidden md:flex relative w-[40%] bg-gradient-to-br from-primary/5 to-primary/10 items-center justify-center p-8 lg:p-12 overflow-hidden">
          <svg
            className="absolute top-0 right-0 h-full w-[60px] lg:w-[80px]"
            viewBox="0 0 80 580"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="none"
          >
            <path
              d="M80 0 C20 80, 60 160, 10 240 C-20 300, 50 360, 20 440 C0 500, 40 540, 80 580 L80 0 Z"
              fill="white"
              opacity="1"
            />
          </svg>

          <div className="relative z-10 flex flex-col items-center text-center space-y-6 max-w-[240px]">
            <Image
              src="/brand/logo-dfp.png"
              alt="Logo DFP"
              width={160}
              height={160}
              className="object-contain drop-shadow-lg"
              priority
            />

            <div className="space-y-2">
              <h2 className="text-lg font-bold text-primary-dark tracking-tight drop-shadow-sm">
                DIOS FUENTE DE PODER
              </h2>
              <p className="text-sm text-primary-dark/70 leading-relaxed">
                Sistema de Registro
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 md:w-[60%] flex flex-col items-center justify-center p-6 sm:p-8 md:p-10 lg:p-12">
          {children}
        </div>
      </div>
    </div>
  )
}

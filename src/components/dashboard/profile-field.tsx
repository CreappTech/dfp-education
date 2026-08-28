import { cn } from "@/lib/utils"

interface ProfileFieldProps {
  label: string
  value?: string
  htmlFor?: string
  children?: React.ReactNode
  className?: string
  span?: 1 | 2
}

export function ProfileField({
  label,
  value,
  htmlFor,
  children,
  className,
  span = 1,
}: ProfileFieldProps) {
  return (
    <div
      className={cn(
        span === 2 && "md:col-span-2",
        className
      )}
    >
      <label
        htmlFor={htmlFor}
        className="block text-xs font-medium text-muted-foreground mb-1.5"
      >
        {label}
      </label>
      {children || (
        <p className="text-sm text-foreground truncate">{value || "—"}</p>
      )}
    </div>
  )
}

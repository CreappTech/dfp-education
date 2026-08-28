# Sistema de Diseño: Tarjetas (Cards)

## Definición

Las tarjetas son el contenedor principal para agrupar contenido relacionado en el dashboard. Deben transmitir limpieza, jerarquía y profundidad sin usar bordes sólidos visibles.

## Estilo Estándar

### Propiedades base

| Propiedad | Valor |
|-----------|-------|
| **Fondo** | `bg-card` (`#FFFFFF`) |
| **Radio de esquina** | `rounded-xl` (12px) |
| **Borde** | **NINGUNO** — no usar `border` |
| **Sombra** | `shadow-[0_1px_3px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)]` |
| **Padding** | `p-6` (24px) |

### Sombra estándar

La sombra debe ser siempre de **dos capas** para un efecto sutil y natural:

```
shadow-[0_1px_3px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)]
```

- **Capa 1**: `0 1px 3px rgba(0,0,0,0.06)` — sombra difusa principal
- **Capa 2**: `0 1px 2px rgba(0,0,0,0.04)` — sombra de contacto sutil

### Clases CSS del componente Card

```tsx
// src/components/ui/card.tsx
"rounded-xl bg-card text-card-foreground shadow-[0_1px_3px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)]"
```

## Uso Correcto

### ✅ Correcto — Usar el componente Card

```tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

<Card>
  <CardHeader>
    <CardTitle>Título de sección</CardTitle>
  </CardHeader>
  <CardContent>
    <p>Contenido aquí</p>
  </CardContent>
</Card>
```

### ✅ Correcto — Div con mismo estilo (cuando no se usa Card)

```tsx
<div className="rounded-xl bg-card p-6 shadow-[0_1px_3px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)]">
  Contenido
</div>
```

### ❌ Incorrecto — Con borde sólido

```tsx
// NO usar border
<div className="rounded-xl border bg-card shadow-sm">
```

### ❌ Incorrecto — Con shadow-sm

```tsx
// NO usar shadow-sm (muy plano)
<div className="rounded-xl bg-card p-6 shadow-sm">
```

### ❌ Incorrecto — Shadow de una sola capa

```tsx
// NO usar shadow de una sola capa
<div className="rounded-xl bg-card shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
```

## Espaciado entre tarjetas

- **Gap vertical**: `space-y-6` (24px) o `gap-6`
- **En grids**: `gap-6`

## Separadores internos

Cuando se necesite separar contenido dentro de una tarjeta:

```tsx
<div className="border-t border-border" />
```

- Usar `border-t` (solo borde superior)
- Color: `border-border` (`#E2E8F0`)
- No usar `border` completo dentro de tarjetas

## Variantes

### Tarjeta con header y acción

```tsx
<Card>
  <CardHeader className="flex flex-row items-center justify-between space-y-0">
    <CardTitle>Título</CardTitle>
    <Button variant="outline" size="sm">Acción</Button>
  </CardHeader>
  <CardContent>
    Contenido
  </CardContent>
</Card>
```

### Tarjeta de peligro (Zona de Peligro)

```tsx
<Card>
  <CardHeader>
    <CardTitle className="text-destructive">Zona de Peligro</CardTitle>
  </CardHeader>
  <CardContent>
    {/* Botones rojos aquí */}
  </CardContent>
</Card>
```

## Paleta de colores referencial

| Uso | Color | Variable |
|-----|-------|----------|
| Fondo de tarjeta | `#FFFFFF` | `bg-card` |
| Fondo de página | `#F7F9FC` | `bg-background` |
| Texto principal | `#1E293B` | `text-foreground` |
| Texto secundario | `#64748B` | `text-muted-foreground` |
| Borde de separador | `#E2E8F0` | `border-border` |
| Primario (azul) | `#1664F2` | `text-primary` |
| Fondo suave azul | `#EFF4FF` | `bg-[#EFF4FF]` |
| Peligro (rojo) | `#DC2626` | `text-[#DC2626]` |
| Fondo peligro | `#FEF2F2` | `bg-[#FEF2F2]` |

## Archivos de referencia

- Componente Card: `src/components/ui/card.tsx`
- Ejemplo de uso: `src/app/dashboard/perfil/page.tsx`
- Variables CSS: `src/app/globals.css`

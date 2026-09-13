const COLOMBIA_TZ = 'America/Bogota'

/** Fecha "hoy" en zona horaria de Colombia (UTC-5), formato YYYY-MM-DD.
 *  Usa Intl, por lo que funciona igual en servidor (Node) y navegador,
 *  sin depender de la zona horaria del host ni de UTC de Postgres. */
export function hoyColombia(): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: COLOMBIA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const v: Record<string, string> = {}
  for (const p of parts) {
    if (p.type !== 'literal') v[p.type] = p.value
  }
  return `${v.year}-${v.month}-${v.day}`
}
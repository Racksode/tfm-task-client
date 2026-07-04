/**
 * Utilidades de fecha "solo día" para los formularios. La entrada del usuario es
 * `dd/mm/aaaa` (formato es-ES del campo `DateField`); internamente se trabaja con
 * `Date` a **medianoche local** para ser coherente con cómo se persiste el resto
 * de fechas del proyecto (`workDate`, `startOfToday`…) y evitar el desfase de un
 * día que producía `new Date("aaaa-mm-dd")` (medianoche UTC) en zonas negativas.
 */

const SPANISH = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * `dd/mm/aaaa` (o `aaaa-mm-dd` por retrocompatibilidad) → `Date` a medianoche
 * local. Cadena vacía → `null`. Formato o fecha imposible (p. ej. 31/02) → `null`.
 */
export function parseSpanishDate(value: string): Date | null {
  const v = value.trim();
  if (!v) {
    return null;
  }

  let year: number;
  let month: number;
  let day: number;

  const es = SPANISH.exec(v);
  if (es) {
    day = Number(es[1]);
    month = Number(es[2]);
    year = Number(es[3]);
  } else {
    const iso = ISO.exec(v);
    if (!iso) {
      return null;
    }
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const date = new Date(year, month - 1, day);
  // Rechaza desbordes de calendario (31/02 → 03/03) comprobando que los
  // componentes se conservan tras la normalización de Date.
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/**
 * `Date` → `"dd/mm/aaaa"` con componentes **locales** (nunca `toISOString`, que
 * es UTC y desplazaría el día). `null` → `""`, apto como `defaultValue` del campo.
 */
export function formatSpanishDateInput(date: Date | null): string {
  if (!date) {
    return "";
  }
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${date.getFullYear()}`;
}

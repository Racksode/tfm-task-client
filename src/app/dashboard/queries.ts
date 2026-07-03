import { TimeEntryType } from "@prisma/client";

import { prisma } from "@/lib/prisma";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKS = 8;

/** Medianoche local del día de una fecha (misma convención que workDate). */
const startOfLocalDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Número de semana ISO 8601 (algoritmo del jueves) del día de calendario dado. */
const getIsoWeek = (date: Date) => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7));
  const january4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((d.getTime() - january4.getTime()) / DAY_MS - 3 + ((january4.getUTCDay() + 6) % 7)) / 7);
};

export type WeeklyHours = {
  /** Etiqueta "S{semana ISO}". */
  label: string;
  minutes: number;
  isCurrent: boolean;
};

/**
 * Minutos registrados por semana ISO en las últimas 8 semanas (la actual
 * incluida), con el mismo criterio de agregación que los KPIs mensuales:
 * excluye el cronómetro en curso. Los límites de semana se calculan en hora
 * **local**, coherentes con cómo se persiste workDate (medianoche local, ver
 * `startOfToday`/`parseDateOnly` en times/actions.ts) y con los KPIs mensuales;
 * de lo contrario, bajo una zona horaria distinta de UTC, un registro de lunes
 * a las 00:00 local caería en la semana anterior. Semanas sin registros a 0.
 */
export async function getWeeklyHours(now: Date): Promise<WeeklyHours[]> {
  const today = startOfLocalDay(now);
  const currentMonday = startOfLocalDay(today);
  currentMonday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const rangeStart = startOfLocalDay(currentMonday);
  rangeStart.setDate(currentMonday.getDate() - (WEEKS - 1) * 7);

  const entries = await prisma.timeEntry.findMany({
    where: {
      workDate: { gte: rangeStart },
      NOT: { type: TimeEntryType.START_STOP, endedAt: null },
    },
    select: { workDate: true, durationMinutes: true },
  });

  const buckets = Array.from({ length: WEEKS }, (_, i) => {
    const monday = startOfLocalDay(rangeStart);
    monday.setDate(rangeStart.getDate() + i * 7);
    return {
      label: `S${getIsoWeek(monday)}`,
      minutes: 0,
      isCurrent: i === WEEKS - 1,
    };
  });

  const rangeStartMs = rangeStart.getTime();
  for (const entry of entries) {
    // Días de calendario locales desde el inicio del rango; Math.round tolera el
    // salto de ±1 h en los cambios de horario de verano.
    const days = Math.round(
      (startOfLocalDay(entry.workDate).getTime() - rangeStartMs) / DAY_MS,
    );
    const index = Math.floor(days / 7);
    if (index >= 0 && index < WEEKS) {
      buckets[index].minutes += entry.durationMinutes;
    }
  }

  return buckets;
}

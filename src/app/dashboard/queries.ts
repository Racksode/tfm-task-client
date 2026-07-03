import { TimeEntryType } from "@prisma/client";

import { prisma } from "@/lib/prisma";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const WEEKS = 8;

/** Número de semana ISO 8601 (algoritmo del jueves de la semana). */
const getIsoWeek = (date: Date) => {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7));
  const january4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((d.getTime() - january4.getTime()) / 86_400_000 - 3 + ((january4.getUTCDay() + 6) % 7)) / 7);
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
 * excluye el cronómetro en curso. Los cálculos de calendario se hacen en UTC,
 * coherentes con cómo se persiste workDate. Semanas sin registros quedan a 0.
 */
export async function getWeeklyHours(now: Date): Promise<WeeklyHours[]> {
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const currentMonday = new Date(today.getTime() - ((today.getUTCDay() + 6) % 7) * 86_400_000);
  const rangeStart = new Date(currentMonday.getTime() - (WEEKS - 1) * WEEK_MS);

  const entries = await prisma.timeEntry.findMany({
    where: {
      workDate: { gte: rangeStart },
      NOT: { type: TimeEntryType.START_STOP, endedAt: null },
    },
    select: { workDate: true, durationMinutes: true },
  });

  const buckets = Array.from({ length: WEEKS }, (_, i) => {
    const monday = new Date(rangeStart.getTime() + i * WEEK_MS);
    return {
      label: `S${getIsoWeek(monday)}`,
      minutes: 0,
      isCurrent: i === WEEKS - 1,
    };
  });

  for (const entry of entries) {
    const index = Math.floor((entry.workDate.getTime() - rangeStart.getTime()) / WEEK_MS);
    if (index >= 0 && index < WEEKS) {
      buckets[index].minutes += entry.durationMinutes;
    }
  }

  return buckets;
}

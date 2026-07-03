import { cn } from "@/lib/utils";

import type { WeeklyHours } from "./queries";

import { formatHours } from "@/app/reports/status";

type WeeklyHoursChartProps = {
  weeks: WeeklyHours[];
};

/**
 * Gráfica de barras en CSS puro (sin librería de charts, decisión de alcance
 * del rediseño 1A): una barra por semana ISO, la actual resaltada en teal.
 */
export function WeeklyHoursChart({ weeks }: WeeklyHoursChartProps) {
  const maxMinutes = Math.max(1, ...weeks.map((week) => week.minutes));
  const summary = weeks
    .map((week) => `${week.label}: ${formatHours(week.minutes / 60)}`)
    .join(", ");

  return (
    <div
      role="img"
      aria-label={`Horas registradas por semana. ${summary}`}
      className="flex h-40 items-end gap-3.5"
    >
      {weeks.map((week) => (
        <div
          key={week.label}
          className="flex h-full flex-1 flex-col items-center justify-end gap-2"
          aria-hidden
        >
          <div
            className={cn(
              "w-full rounded-t-[7px]",
              week.isCurrent ? "bg-primary" : "bg-primary/20",
            )}
            style={{ height: `${Math.round((week.minutes / maxMinutes) * 100)}%` }}
            title={`${week.label}: ${formatHours(week.minutes / 60)}`}
          />
          <span
            className={cn(
              "text-[11px] font-semibold",
              week.isCurrent ? "font-bold text-primary" : "text-muted-foreground",
            )}
          >
            {week.label}
          </span>
        </div>
      ))}
    </div>
  );
}

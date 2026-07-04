import { ProjectStatus, TaskStatus, TimeEntryType } from "@prisma/client";
import {
  Clock,
  Coins,
  Eye,
  FolderKanban,
  ListChecks,
  PauseCircle,
  Play,
  Timer,
} from "lucide-react";
import Link from "next/link";

import { getActiveTimer } from "@/app/times/active-timer";
import {
  REPORT_STATUS_BADGE,
  REPORT_STATUS_LABELS,
  formatCurrency,
  formatHours,
} from "@/app/reports/status";
import { iconActionClass } from "@/components/data/icon-action";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireStaff } from "@/lib/auth-guards";
import { can, canViewCosts, isAdmin } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { prisma } from "@/lib/prisma";

import { getWeeklyHours } from "./queries";
import { WeeklyHoursChart } from "./weekly-hours-chart";

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("es-ES", { dateStyle: "short" }).format(date);

const formatTime = (date: Date) =>
  new Intl.DateTimeFormat("es-ES", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);

/** Variación porcentual vs. el mes anterior; null si no hay base de comparación. */
const trendPct = (current: number, previous: number | null) =>
  previous ? Math.round(((current - previous) / previous) * 100) : null;

type KpiCardProps = {
  label: string;
  value: string;
  icon: typeof Clock;
  href?: string;
  /** Variación vs. mes anterior; se oculta el badge si es null. */
  trend?: number | null;
};

function KpiCard({ label, value, icon: Icon, href, trend }: KpiCardProps) {
  const content = (
    <Card className="h-full">
      <CardContent className="grid gap-4 p-6">
        <div className="flex items-center justify-between">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="size-5" />
          </span>
          {trend != null ? (
            <span
              className={cn(
                "rounded-full px-2 py-1 text-[11px] font-bold",
                trend >= 0
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700",
              )}
            >
              {trend >= 0 ? "+" : ""}
              {trend}%
            </span>
          ) : null}
        </div>
        <div className="grid gap-1">
          <span className="text-[28px] font-extrabold leading-none tracking-tight tabular-nums">
            {value}
          </span>
          <span className="text-sm text-muted-foreground">{label}</span>
        </div>
      </CardContent>
    </Card>
  );

  return href ? (
    <Link href={href} className="transition-opacity hover:opacity-80">
      {content}
    </Link>
  ) : (
    content
  );
}

/**
 * Panel de inicio del staff (docs/11 §5.3): KPIs del mes en curso (mismo
 * criterio de agregación que los reportes: excluye el cronómetro en curso)
 * con tendencia vs. el mes anterior, gráfica de horas por semana (CSS puro,
 * decisión de alcance del rediseño 1A), cronómetro activo del usuario,
 * reportes recientes y tareas en progreso.
 */
export default async function DashboardPage() {
  const session = await requireStaff();
  const role = session.user.role;
  const showCosts = canViewCosts(role);
  // INTERNAL no accede a proyectos/tareas/reportes: sus KPIs/tarjetas se
  // muestran sin enlaces muertos y la card de reportes se oculta.
  const canProjects = can(role, "view", "projects");
  const canTasks = can(role, "view", "tasks");
  const canReports = can(role, "view", "reports");

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [
    monthTotals,
    prevMonthTotals,
    weeklyHours,
    activeProjects,
    openTasks,
    recentReports,
    inProgressTasks,
    timer,
  ] = await Promise.all([
    prisma.timeEntry.aggregate({
      where: {
        workDate: { gte: monthStart },
        NOT: { type: TimeEntryType.START_STOP, endedAt: null },
      },
      _sum: { durationMinutes: true, estimatedCost: true },
    }),
    prisma.timeEntry.aggregate({
      where: {
        workDate: { gte: prevMonthStart, lt: monthStart },
        NOT: { type: TimeEntryType.START_STOP, endedAt: null },
      },
      _sum: { durationMinutes: true, estimatedCost: true },
    }),
    getWeeklyHours(now),
    prisma.project.count({ where: { status: ProjectStatus.ACTIVE } }),
    prisma.task.count({
      where: {
        status: { in: [TaskStatus.PENDING, TaskStatus.IN_PROGRESS] },
      },
    }),
    prisma.report.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        periodStart: true,
        periodEnd: true,
        totalHours: true,
        status: true,
        client: { select: { name: true } },
      },
    }),
    prisma.task.findMany({
      where: {
        status: TaskStatus.IN_PROGRESS,
        // ADMIN+ ve todas; el resto (INTERNAL) solo las que le tocan: donde es
        // responsable o donde ha imputado tiempo. Así el enlace a la tarea
        // siempre apunta a una que puede abrir (ver tasks/[id]).
        ...(isAdmin(role)
          ? {}
          : {
              OR: [
                { responsibleId: session.user.id },
                { timeEntries: { some: { userId: session.user.id } } },
              ],
            }),
      },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        project: { select: { name: true } },
        responsible: { select: { name: true } },
      },
    }),
    getActiveTimer(session.user.id),
  ]);

  const monthMinutes = monthTotals._sum.durationMinutes ?? 0;
  const monthCost = monthTotals._sum.estimatedCost;
  const prevMinutes = prevMonthTotals._sum.durationMinutes ?? 0;
  const prevCost = prevMonthTotals._sum.estimatedCost;
  const monthLabel = new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
  }).format(now);

  return (
    <AppShell title="Dashboard" subtitle={`Resumen de ${monthLabel}`}>
      <div className="grid gap-5 p-8">
        <div
          className={cn(
            "grid gap-4 sm:grid-cols-2",
            showCosts ? "xl:grid-cols-4" : "xl:grid-cols-3",
          )}
        >
          <KpiCard
            label={`Horas de ${monthLabel}`}
            value={formatHours(monthMinutes / 60)}
            icon={Clock}
            href="/times"
            trend={trendPct(monthMinutes, prevMinutes)}
          />
          {showCosts ? (
            <KpiCard
              label={`Coste estimado de ${monthLabel}`}
              value={monthCost ? formatCurrency(Number(monthCost)) : "—"}
              icon={Coins}
              href="/times"
              trend={
                monthCost != null && prevCost != null
                  ? trendPct(Number(monthCost), Number(prevCost) || null)
                  : null
              }
            />
          ) : null}
          <KpiCard
            label="Proyectos activos"
            value={String(activeProjects)}
            icon={FolderKanban}
            href={canProjects ? "/projects" : undefined}
          />
          <KpiCard
            label="Tareas abiertas"
            value={String(openTasks)}
            icon={ListChecks}
            href={canTasks ? "/tasks" : undefined}
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Horas registradas</CardTitle>
              <p className="text-xs text-muted-foreground">Últimas 8 semanas</p>
            </CardHeader>
            <CardContent>
              <WeeklyHoursChart weeks={weeklyHours} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Timer className="size-4 text-primary" />
                Cronómetro en curso
              </CardTitle>
            </CardHeader>
            <CardContent className="flex h-full flex-col items-center justify-center gap-4 pb-8 text-center">
              {timer ? (
                <>
                  <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Timer className="size-8" />
                  </span>
                  <p className="max-w-52 text-sm text-muted-foreground">
                    Trabajando en{" "}
                    <Link
                      href={`/tasks/${timer.taskId}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {timer.taskTitle}
                    </Link>{" "}
                    desde el {formatTime(timer.startedAt)}.
                  </p>
                </>
              ) : (
                <>
                  <span className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <PauseCircle className="size-8" />
                  </span>
                  <p className="max-w-52 text-sm text-muted-foreground">
                    No tienes ningún cronómetro en marcha.
                  </p>
                  {/* El cronómetro se inicia desde /times (control de proyecto→
                      tarea) o desde el detalle de tarea (ADMIN+). */}
                  <Link
                    href="/times"
                    className="inline-flex items-center gap-2 rounded-[10px] bg-primary px-5 py-2.5 text-[13px] font-bold text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    <Play className="size-4" />
                    Iniciar cronómetro
                  </Link>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <div className={cn("grid gap-4", canReports && "lg:grid-cols-2")}>
          {canReports ? (
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Reportes recientes</CardTitle>
              <Link
                href="/reports"
                className="text-[13px] font-semibold text-primary hover:underline"
              >
                Ver todos
              </Link>
            </CardHeader>
            <CardContent className="p-0 pb-2">
              {recentReports.length === 0 ? (
                <p className="px-6 pb-4 text-sm text-muted-foreground">
                  Todavía no hay reportes.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead>Cliente</TableHead>
                      <TableHead>Periodo</TableHead>
                      <TableHead className="text-right">Horas</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Ver</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell className="font-semibold">
                          {report.client.name}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatDate(report.periodStart)} –{" "}
                          {formatDate(report.periodEnd)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {report.totalHours
                            ? formatHours(Number(report.totalHours))
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <Badge className={REPORT_STATUS_BADGE[report.status]}>
                            {REPORT_STATUS_LABELS[report.status]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end">
                            <Link
                              href={`/reports/${report.id}`}
                              className={iconActionClass("view")}
                              aria-label="Ver reporte"
                              title="Ver reporte"
                            >
                              <Eye className="size-4" />
                            </Link>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
          ) : null}

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Tareas en progreso</CardTitle>
              {canTasks ? (
                <Link
                  href="/tasks"
                  className="text-[13px] font-semibold text-primary hover:underline"
                >
                  Ver todas
                </Link>
              ) : null}
            </CardHeader>
            <CardContent className="p-0 pb-2">
              {inProgressTasks.length === 0 ? (
                <p className="px-6 pb-4 text-sm text-muted-foreground">
                  No hay tareas en progreso.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead>Tarea</TableHead>
                      <TableHead>Proyecto</TableHead>
                      <TableHead>Responsable</TableHead>
                      <TableHead className="text-right">Ver</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inProgressTasks.map((task) => (
                      <TableRow key={task.id}>
                        <TableCell className="font-semibold">
                          <Link
                            href={`/tasks/${task.id}`}
                            className="text-primary hover:underline"
                          >
                            {task.title}
                          </Link>
                        </TableCell>
                        <TableCell>{task.project.name}</TableCell>
                        <TableCell>
                          {task.responsible?.name ? (
                            <span className="flex items-center gap-2">
                              <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                                {task.responsible.name.charAt(0).toUpperCase()}
                              </span>
                              {task.responsible.name}
                            </span>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end">
                            <Link
                              href={`/tasks/${task.id}`}
                              className={iconActionClass("view")}
                              aria-label="Ver tarea"
                              title="Ver tarea"
                            >
                              <Eye className="size-4" />
                            </Link>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

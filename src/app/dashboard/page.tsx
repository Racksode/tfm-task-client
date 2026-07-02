import { ProjectStatus, TaskStatus, TimeEntryType } from "@prisma/client";
import {
  Clock,
  Coins,
  Eye,
  FolderKanban,
  ListChecks,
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
import { PageHeader } from "@/components/layout/page-header";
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
import { prisma } from "@/lib/prisma";

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("es-ES", { dateStyle: "short" }).format(date);

const formatTime = (date: Date) =>
  new Intl.DateTimeFormat("es-ES", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);

type KpiCardProps = {
  label: string;
  value: string;
  icon: typeof Clock;
  href?: string;
};

function KpiCard({ label, value, icon: Icon, href }: KpiCardProps) {
  const content = (
    <Card className="h-full">
      <CardContent className="flex items-center gap-4 p-6">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Icon className="size-5" />
        </span>
        <div className="grid gap-0.5">
          <span className="text-2xl font-semibold tracking-tight">{value}</span>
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
 * criterio de agregación que los reportes: excluye el cronómetro en curso),
 * cronómetro activo del usuario, reportes recientes y tareas en progreso.
 * Sin gráficas ni filtros: el dashboard estadístico queda aplazado por RF.
 */
export default async function DashboardPage() {
  const session = await requireStaff();

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [monthTotals, activeProjects, openTasks, recentReports, inProgressTasks, timer] =
    await Promise.all([
      prisma.timeEntry.aggregate({
        where: {
          workDate: { gte: monthStart },
          NOT: { type: TimeEntryType.START_STOP, endedAt: null },
        },
        _sum: { durationMinutes: true, estimatedCost: true },
      }),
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
        where: { status: TaskStatus.IN_PROGRESS },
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
  const monthLabel = new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
  }).format(now);

  return (
    <AppShell>
      <div className="grid gap-6 p-8">
        <PageHeader title="Dashboard" />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label={`Horas de ${monthLabel}`}
            value={formatHours(monthMinutes / 60)}
            icon={Clock}
            href="/times"
          />
          <KpiCard
            label={`Coste estimado de ${monthLabel}`}
            value={monthCost ? formatCurrency(Number(monthCost)) : "—"}
            icon={Coins}
            href="/times"
          />
          <KpiCard
            label="Proyectos activos"
            value={String(activeProjects)}
            icon={FolderKanban}
            href="/projects"
          />
          <KpiCard
            label="Tareas abiertas"
            value={String(openTasks)}
            icon={ListChecks}
            href="/tasks"
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Timer className="size-4 text-primary" />
              Cronómetro en curso
            </CardTitle>
          </CardHeader>
          <CardContent>
            {timer ? (
              <p className="text-sm">
                Trabajando en{" "}
                <Link
                  href={`/tasks/${timer.taskId}`}
                  className="font-medium text-primary hover:underline"
                >
                  {timer.taskTitle}
                </Link>{" "}
                desde el {formatTime(timer.startedAt)}.
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                No tienes ningún cronómetro en marcha.
              </p>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Reportes recientes</CardTitle>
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
                        <TableCell className="font-medium">
                          {report.client.name}
                        </TableCell>
                        <TableCell>
                          {formatDate(report.periodStart)} –{" "}
                          {formatDate(report.periodEnd)}
                        </TableCell>
                        <TableCell className="text-right">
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

          <Card>
            <CardHeader>
              <CardTitle>Tareas en progreso</CardTitle>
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
                        <TableCell className="font-medium">{task.title}</TableCell>
                        <TableCell>{task.project.name}</TableCell>
                        <TableCell>{task.responsible?.name ?? "—"}</TableCell>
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

import { TimeEntryType } from "@prisma/client";
import { Eye } from "lucide-react";
import Link from "next/link";

import { PROJECT_STATUS_LABELS } from "@/app/projects/status";
import { formatHours } from "@/app/reports/status";
import { TASK_STATUS_BADGE, TASK_STATUS_LABELS } from "@/app/tasks/status";
import { iconActionClass } from "@/components/data/icon-action";
import { PortalShell } from "@/components/layout/portal-shell";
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
import { requireClient } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("es-ES", { dateStyle: "short" }).format(date);

/**
 * Área de cliente (CU-11): consulta de solo lectura de lo asociado al propio
 * cliente y marcado como visible (RN-02/20/21). Las tareas requieren proyecto
 * visible Y tarea visible; las horas se muestran agregadas por tarea (sin coste
 * ni notas internas, RN-17), excluyendo el cronómetro en curso.
 */
export default async function PortalPage() {
  const session = await requireClient();
  const clientId = session.user.clientId;

  if (!clientId) {
    return (
      <PortalShell>
        <div className="grid gap-4 p-8">
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              Tu usuario no está vinculado a ningún cliente. Contacta con el
              equipo para activar tu acceso.
            </CardContent>
          </Card>
        </div>
      </PortalShell>
    );
  }

  const [client, projects, reports] = await Promise.all([
    prisma.client.findUnique({
      where: { id: clientId },
      select: { name: true },
    }),
    prisma.project.findMany({
      where: { clientId, visibleToClient: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        status: true,
        tasks: {
          where: { visibleToClient: true },
          orderBy: { title: "asc" },
          select: {
            id: true,
            title: true,
            status: true,
            timeEntries: {
              where: { NOT: { type: TimeEntryType.START_STOP, endedAt: null } },
              select: { durationMinutes: true },
            },
          },
        },
      },
    }),
    prisma.report.findMany({
      where: { clientId, visibleToClient: true },
      orderBy: [{ periodEnd: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        periodStart: true,
        periodEnd: true,
        totalHours: true,
        project: { select: { name: true } },
      },
    }),
  ]);

  return (
    <PortalShell clientName={client?.name}>
      <div className="grid gap-6 p-8">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Hola{session.user.name ? `, ${session.user.name}` : ""}
          </h1>
          <p className="text-muted-foreground">
            Estado de los trabajos compartidos contigo y reportes disponibles.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Proyectos</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 p-0 pb-2">
            {projects.length === 0 ? (
              <p className="px-6 pb-4 text-sm text-muted-foreground">
                Todavía no hay proyectos compartidos contigo.
              </p>
            ) : (
              projects.map((project) => (
                <div key={project.id} className="grid gap-2">
                  <div className="flex items-center gap-3 px-6">
                    <h2 className="font-medium">{project.name}</h2>
                    <Badge variant="outline">
                      {PROJECT_STATUS_LABELS[project.status]}
                    </Badge>
                  </div>
                  {project.tasks.length === 0 ? (
                    <p className="px-6 pb-2 text-sm text-muted-foreground">
                      Sin tareas compartidas en este proyecto.
                    </p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                          <TableHead>Tarea</TableHead>
                          <TableHead>Estado</TableHead>
                          <TableHead className="text-right">
                            Horas dedicadas
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {project.tasks.map((task) => {
                          const minutes = task.timeEntries.reduce(
                            (total, entry) => total + entry.durationMinutes,
                            0,
                          );
                          return (
                            <TableRow key={task.id}>
                              <TableCell className="font-medium">
                                {task.title}
                              </TableCell>
                              <TableCell>
                                <Badge className={TASK_STATUS_BADGE[task.status]}>
                                  {TASK_STATUS_LABELS[task.status]}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                {minutes > 0 ? formatHours(minutes / 60) : "—"}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Reportes</CardTitle>
          </CardHeader>
          <CardContent className="p-0 pb-2">
            {reports.length === 0 ? (
              <p className="px-6 pb-4 text-sm text-muted-foreground">
                Todavía no hay reportes disponibles.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead>Periodo</TableHead>
                    <TableHead>Proyecto</TableHead>
                    <TableHead className="text-right">Horas</TableHead>
                    <TableHead className="text-right">Ver</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">
                        {formatDate(report.periodStart)} –{" "}
                        {formatDate(report.periodEnd)}
                      </TableCell>
                      <TableCell>
                        {report.project?.name ?? "Todos los proyectos"}
                      </TableCell>
                      <TableCell className="text-right">
                        {report.totalHours
                          ? formatHours(Number(report.totalHours))
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end">
                          <Link
                            href={`/portal/reports/${report.id}`}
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
      </div>
    </PortalShell>
  );
}

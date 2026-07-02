import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { formatHours } from "@/app/reports/status";
import { actionButtonClass } from "@/components/data/icon-action";
import { PortalShell } from "@/components/layout/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireClient } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";

type PortalReportPageProps = {
  params: Promise<{ id: string }>;
};

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("es-ES", { dateStyle: "long" }).format(date);

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="text-sm">{children}</span>
    </div>
  );
}

/**
 * Detalle de reporte para el cliente (CU-11): accesible solo si el reporte es
 * de su cliente y está marcado visible (RN-02); en otro caso, notFound. Muestra
 * periodo, horas y el resumen para el cliente (`aiSummary`); nunca el resumen
 * interno ni el coste (RN-17).
 */
export default async function PortalReportPage({
  params,
}: PortalReportPageProps) {
  const session = await requireClient();
  const { id } = await params;
  const clientId = session.user.clientId;

  if (!clientId) {
    notFound();
  }

  const report = await prisma.report.findFirst({
    where: { id, clientId, visibleToClient: true },
    select: {
      id: true,
      periodStart: true,
      periodEnd: true,
      totalHours: true,
      aiSummary: true,
      client: { select: { name: true } },
      project: { select: { name: true } },
    },
  });

  if (!report) {
    notFound();
  }

  return (
    <PortalShell clientName={report.client.name}>
      <div className="grid gap-6 p-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">
            Reporte: {formatDate(report.periodStart)} –{" "}
            {formatDate(report.periodEnd)}
          </h1>
          <Link href="/portal" className={actionButtonClass("back")}>
            <ArrowLeft className="size-4" />
            Volver al portal
          </Link>
        </header>

        <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
          <Card>
            <CardHeader>
              <CardTitle>Información</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <Field label="Cliente">{report.client.name}</Field>
              <Field label="Proyecto">
                {report.project?.name ?? "Todos los proyectos"}
              </Field>
              <Field label="Periodo">
                {formatDate(report.periodStart)} –{" "}
                {formatDate(report.periodEnd)}
              </Field>
              <Field label="Horas dedicadas">
                {report.totalHours
                  ? formatHours(Number(report.totalHours))
                  : "—"}
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Resumen del trabajo realizado</CardTitle>
            </CardHeader>
            <CardContent>
              {report.aiSummary ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed">
                  {report.aiSummary}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  El resumen de este reporte aún no está disponible.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PortalShell>
  );
}

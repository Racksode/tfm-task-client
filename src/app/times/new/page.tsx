import { RateStatus } from "@prisma/client";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { actionButtonClass } from "@/components/data/icon-action";
import { AppShell } from "@/components/layout/app-shell";
import { requireStaff } from "@/lib/auth-guards";
import { appConfig } from "@/lib/config";
import { can, canViewCosts } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { createTimeEntry } from "../actions";
import { toRateOptions } from "../rate-cost";
import { TimeForm } from "../time-form";

type NewTimePageProps = {
  searchParams: Promise<{ taskId?: string }>;
};

export default async function NewTimePage({ searchParams }: NewTimePageProps) {
  const session = await requireStaff();

  if (!can(session.user.role, "create", "times")) {
    redirect("/times");
  }

  const { taskId } = await searchParams;

  const [projects, tasks, rates] = await Promise.all([
    prisma.project.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        clientId: true,
        client: { select: { name: true } },
      },
    }),
    prisma.task.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, projectId: true },
    }),
    prisma.rate.findMany({
      where: { status: RateStatus.ACTIVE },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        hourlyAmount: true,
        currency: true,
        scope: true,
        status: true,
        isDefault: true,
        clientId: true,
        projectId: true,
      },
    }),
  ]);

  const projectOptions = projects.map((project) => ({
    id: project.id,
    clientId: project.clientId,
    label: `${project.name} — ${project.client.name}`,
  }));

  const taskOptions = tasks.map((task) => ({
    id: task.id,
    projectId: task.projectId,
    label: task.title,
  }));

  return (
    <AppShell
      title="Registrar tiempo"
      actions={
        <Link href="/times" className={actionButtonClass("back")}>
          <ArrowLeft className="size-4" />
          Volver al listado
        </Link>
      }
    >
      <div className="grid gap-6 p-8">
        <TimeForm
          action={createTimeEntry}
          projects={projectOptions}
          tasks={taskOptions}
          rates={toRateOptions(rates, canViewCosts(session.user.role))}
          defaultValues={taskId ? { taskId } : undefined}
          submitLabel="Grabar tiempo"
          dismissMs={appConfig.alertAutoDismissMs}
        />
      </div>
    </AppShell>
  );
}

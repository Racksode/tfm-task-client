import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { requireStaff } from "@/lib/auth-guards";
import { appConfig } from "@/lib/config";
import { can } from "@/lib/permissions";

import { AssistantForm } from "./assistant-form";

/**
 * Asistente IA (PoC de docs/05-ia.md §2.3): interpreta una instrucción en
 * lenguaje natural y propone una acción estructurada («registrar tiempo») que
 * solo se ejecuta con confirmación explícita del usuario.
 */
export default async function AssistantPage() {
  const session = await requireStaff();

  if (!can(session.user.role, "view", "assistant")) {
    redirect("/dashboard");
  }

  return (
    <AppShell>
      <div className="grid gap-6 p-8">
        <PageHeader title="Asistente IA" />
        <AssistantForm dismissMs={appConfig.alertAutoDismissMs} />
      </div>
    </AppShell>
  );
}

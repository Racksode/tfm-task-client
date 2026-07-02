import type { ReactNode } from "react";

import { auth } from "@/auth";
import { appConfig } from "@/lib/config";

import { UserMenu } from "./user-menu";

type PortalShellProps = {
  /** Nombre de la empresa cliente mostrado en la cabecera. */
  clientName?: string | null;
  children: ReactNode;
};

/**
 * Shell ligero del área de cliente: sin menú lateral interno (el portal es una
 * única vista de consulta), con cabecera de marca + cliente y footer con versión.
 */
export async function PortalShell({ clientName, children }: PortalShellProps) {
  const session = await auth();

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center justify-between gap-4 border-b px-6">
        <div className="flex items-center gap-3">
          <span className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
            TC
          </span>
          <span className="font-semibold">Área de cliente</span>
          {clientName ? (
            <span className="hidden text-sm text-muted-foreground sm:inline">
              · {clientName}
            </span>
          ) : null}
        </div>
        <UserMenu name={session?.user?.name} email={session?.user?.email} />
      </header>

      <main className="min-w-0 flex-1 bg-background">{children}</main>

      <footer className="flex items-center justify-between border-t px-6 py-3 text-xs text-muted-foreground">
        <span>© {new Date().getFullYear()} TFM Task Client</span>
        <span>v{appConfig.version}</span>
      </footer>
    </div>
  );
}

import type { ReactNode } from "react";

import { auth } from "@/auth";
import { appConfig } from "@/lib/config";

import { UserMenu } from "./user-menu";

type PortalShellProps = {
  /** Nombre de la empresa cliente mostrado en la cabecera. */
  clientName?: string | null;
  children: ReactNode;
  /** Título de página mostrado como h1 en el topbar. */
  title?: string;
  subtitle?: string;
  /** Acciones de página (links/botones) en el topbar. */
  actions?: ReactNode;
};

/**
 * Shell ligero del área de cliente: sin menú lateral interno (el portal es una
 * única vista de consulta), con cabecera de marca + cliente, topbar sticky con
 * el título de página (diseño 1A) y footer con versión.
 */
export async function PortalShell({
  clientName,
  children,
  title,
  subtitle,
  actions,
}: PortalShellProps) {
  const session = await auth();

  return (
    <div className="flex min-h-svh flex-col">
      <div className="flex h-14 items-center justify-between gap-4 border-b bg-sidebar px-6 text-sidebar-foreground">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-[11px] bg-sidebar-primary text-sm font-extrabold text-sidebar-primary-foreground">
            TC
          </span>
          <span className="font-extrabold">Área de cliente</span>
          {clientName ? (
            <span className="hidden text-sm text-sidebar-foreground/60 sm:inline">
              · {clientName}
            </span>
          ) : null}
        </div>
        <UserMenu name={session?.user?.name} email={session?.user?.email} />
      </div>

      {title ? (
        <header className="sticky top-0 z-10 flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 border-b bg-background/85 px-6 py-3 backdrop-blur">
          <div className="min-w-0 flex-1 basis-52">
            <div className="grid gap-0.5">
              <h1
                className="truncate text-2xl font-extrabold tracking-tight"
                title={title}
              >
                {title}
              </h1>
              {subtitle ? (
                <p className="truncate text-[13px] text-muted-foreground">
                  {subtitle}
                </p>
              ) : null}
            </div>
          </div>
          {actions ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {actions}
            </div>
          ) : null}
        </header>
      ) : null}

      <main className="min-w-0 flex-1 bg-background">{children}</main>

      <footer className="flex items-center justify-between border-t px-6 py-3 text-xs text-muted-foreground">
        <span>© {new Date().getFullYear()} TFM Task Client</span>
        <span>v{appConfig.version}</span>
      </footer>
    </div>
  );
}

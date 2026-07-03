import type { ReactNode } from "react";

import { getActiveTimer } from "@/app/times/active-timer";
import { auth } from "@/auth";
import { appConfig } from "@/lib/config";

import { ActiveTimerIndicator } from "./active-timer-indicator";
import { Nav } from "./nav";
import { SidebarUser } from "./sidebar-user";

type AppShellProps = {
  children: ReactNode;
  /** Título de página mostrado como h1 en el topbar. */
  title?: string;
  subtitle?: string;
  /** Acciones de página (links/botones/dialogs) en el topbar, antes del cronómetro. */
  actions?: ReactNode;
};

export async function AppShell({ children, title, subtitle, actions }: AppShellProps) {
  const session = await auth();
  const role = session?.user?.role;
  const timer = session?.user?.id ? await getActiveTimer(session.user.id) : null;

  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside className="flex w-full shrink-0 flex-col gap-6 bg-sidebar p-4 text-sidebar-foreground md:sticky md:top-0 md:h-svh md:w-[262px] md:overflow-y-auto">
        <div className="flex items-center gap-3 px-2 pt-1">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[11px] bg-sidebar-primary text-sm font-extrabold text-sidebar-primary-foreground">
            TC
          </span>
          <span className="font-extrabold">TFM Task Client</span>
        </div>
        {role ? <Nav role={role} /> : null}
        <div className="mt-auto">
          <SidebarUser
            name={session?.user?.name}
            email={session?.user?.email}
            role={role}
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 border-b bg-background/85 px-6 py-3 backdrop-blur">
          <div className="min-w-0 flex-1 basis-52">
            {title ? (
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
            ) : null}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 empty:hidden">
            {actions}
            {timer ? (
              <>
                {actions ? (
                  <span
                    aria-hidden
                    className="hidden h-6 w-px shrink-0 bg-border sm:block"
                  />
                ) : null}
                <ActiveTimerIndicator
                  taskId={timer.taskId}
                  taskTitle={timer.taskTitle}
                  startedAt={timer.startedAt.toISOString()}
                />
              </>
            ) : null}
          </div>
        </header>
        <main className="min-w-0 flex-1">{children}</main>
        <footer className="flex items-center justify-between border-t px-6 py-3 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} TFM Task Client</span>
          <span>v{appConfig.version}</span>
        </footer>
      </div>
    </div>
  );
}

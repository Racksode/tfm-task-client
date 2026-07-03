"use client";

import { UserRole } from "@prisma/client";
import { ChevronsUpDown, LogOut } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logout } from "@/lib/auth-actions";

const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.SUPERADMIN]: "Superadmin",
  [UserRole.ADMIN]: "Administrador",
  [UserRole.INTERNAL]: "Interno",
  [UserRole.CLIENT]: "Cliente",
};

type SidebarUserProps = {
  name?: string | null;
  email?: string | null;
  role?: UserRole;
};

/**
 * Tarjeta de usuario al pie del sidebar (diseño 1A): avatar con inicial,
 * nombre y rol; despliega el menú con el cierre de sesión.
 */
export function SidebarUser({ name, email, role }: SidebarUserProps) {
  const label = name ?? email ?? "Usuario";
  const initial = label.charAt(0).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-xl bg-white/5 p-3 text-left transition-colors hover:bg-white/10">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-sm font-bold text-sidebar-primary-foreground">
          {initial}
        </span>
        <span className="grid min-w-0 flex-1 leading-tight">
          <span className="truncate text-[13px] font-bold text-sidebar-foreground">
            {label}
          </span>
          {role ? (
            <span className="truncate text-xs text-sidebar-foreground/50">
              {ROLE_LABELS[role]}
            </span>
          ) : null}
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-sidebar-foreground/50" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-56">
        {email ? <DropdownMenuLabel className="truncate">{email}</DropdownMenuLabel> : null}
        <DropdownMenuSeparator />
        <form action={logout}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full">
              <LogOut className="size-4" />
              Cerrar sesión
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

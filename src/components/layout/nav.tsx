"use client";

import { UserRole } from "@prisma/client";
import {
  Building2,
  Clock,
  Coins,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { can, type Section } from "@/lib/permissions";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  section: Section;
};

type NavBlock = {
  /** Rótulo del bloque; solo se pinta si el bloque tiene items visibles. */
  label?: string;
  items: NavItem[];
};

// Bloques de navegación (se separan visualmente). Las secciones de negocio
// se añadirán a su bloque a medida que se implementen los módulos.
const BLOCKS: NavBlock[] = [
  {
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, section: "dashboard" },
    ],
  },
  {
    items: [
      { href: "/clients", label: "Clientes", icon: Building2, section: "clients" },
      { href: "/projects", label: "Proyectos", icon: FolderKanban, section: "projects" },
      { href: "/tasks", label: "Tareas", icon: ListChecks, section: "tasks" },
      { href: "/times", label: "Tiempos", icon: Clock, section: "times" },
      { href: "/reports", label: "Reportes", icon: FileText, section: "reports" },
      { href: "/assistant", label: "Asistente IA", icon: Sparkles, section: "assistant" },
    ],
  },
  {
    label: "Administración",
    items: [
      { href: "/users", label: "Usuarios", icon: Users, section: "users" },
      { href: "/rates", label: "Tarifas", icon: Coins, section: "rates" },
    ],
  },
];

export function Nav({ role }: { role: UserRole }) {
  const pathname = usePathname();

  const blocks = BLOCKS.map((block) => ({
    ...block,
    items: block.items.filter((item) => can(role, "view", item.section)),
  })).filter((block) => block.items.length > 0);

  return (
    <nav className="grid gap-4" aria-label="Secciones">
      {blocks.map((block, index) => (
        <div
          key={index}
          className={cn(
            "grid gap-0.5",
            index > 0 && "border-t border-sidebar-border pt-4",
          )}
        >
          {block.label ? (
            <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-widest text-sidebar-foreground/40">
              {block.label}
            </p>
          ) : null}
          {block.items.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg border-l-2 border-transparent px-3 py-2.5 text-sm font-semibold text-sidebar-foreground/60 transition-colors",
                  "hover:bg-white/5 hover:text-sidebar-foreground",
                  active &&
                    "border-sidebar-primary bg-sidebar-primary/20 font-bold text-sidebar-foreground",
                )}
              >
                <Icon
                  className={cn("size-5 shrink-0", active && "text-teal-300")}
                />
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

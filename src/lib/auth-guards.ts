import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { can, isAdmin, isStaff, type Section } from "@/lib/permissions";

/**
 * Garantiza que existe una sesión activa. Si no, redirige a /login.
 */
export async function requireSession() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  return session;
}

/**
 * Garantiza una sesión de personal interno (INTERNAL, ADMIN o SUPERADMIN).
 * Un rol no autorizado se redirige a la raíz, que reenvía al área que corresponda.
 */
export async function requireStaff() {
  const session = await requireSession();

  if (!isStaff(session.user.role)) {
    redirect("/");
  }

  return session;
}

/**
 * Garantiza una sesión de staff que además pueda **ver** la sección indicada.
 * Un rol staff sin permiso de vista (p. ej. INTERNAL en clientes/proyectos/
 * tareas/reportes) se redirige al dashboard en vez de poder abrir la ruta por
 * URL. El menú ya oculta esas secciones; esto cierra el acceso directo.
 */
export async function requireStaffView(section: Section) {
  const session = await requireStaff();

  if (!can(session.user.role, "view", section)) {
    redirect("/dashboard");
  }

  return session;
}

/**
 * Garantiza una sesión con rol de administración (ADMIN o SUPERADMIN).
 */
export async function requireAdmin() {
  const session = await requireSession();

  if (!isAdmin(session.user.role)) {
    redirect("/");
  }

  return session;
}

/**
 * Garantiza una sesión de cliente (rol CLIENT) para el área /portal.
 * Cualquier otro rol se redirige a la raíz, que reenvía a su área.
 */
export async function requireClient() {
  const session = await requireSession();

  if (session.user.role !== UserRole.CLIENT) {
    redirect("/");
  }

  return session;
}

import { UserRole } from "@prisma/client";

export type Action = "view" | "create" | "update" | "delete" | "manage";

export type Section =
  | "dashboard"
  | "users"
  | "clients"
  | "projects"
  | "tasks"
  | "times"
  | "reports"
  | "assistant"
  | "config"
  | "rates";

export const STAFF_ROLES: UserRole[] = [
  UserRole.SUPERADMIN,
  UserRole.ADMIN,
  UserRole.INTERNAL,
];

export const ADMIN_ROLES: UserRole[] = [UserRole.SUPERADMIN, UserRole.ADMIN];

export const isStaff = (role: UserRole) => STAFF_ROLES.includes(role);

export const isAdmin = (role: UserRole) => ADMIN_ROLES.includes(role);

/**
 * Los importes (costes € y tarifas €/h) son información de negocio: solo
 * ADMIN+. INTERNAL registra tiempos y elige tarifa por nombre/ámbito, pero no
 * ve lo que la empresa cobra (decisión [13], plan 36).
 */
export const canViewCosts = (role: UserRole) => isAdmin(role);

/**
 * Modelo "Opera / Gestiona / Manda" (ADR 0010, refinado en ADR 0011):
 * - SUPERADMIN: todo.
 * - ADMIN: gestión de usuarios, configuración, borrado y todo el negocio.
 * - INTERNAL: **trabajador que solo reporta tiempos** — ve el dashboard y opera
 *   sus tiempos (ver/crear/editar), pero no accede a clientes, proyectos,
 *   tareas, reportes ni asistente (registra tiempo eligiendo la tarea en el
 *   formulario). Sin usuarios/config/tarifas ni importes (ver `canViewCosts`).
 * - CLIENT: sin acceso al área interna.
 */
export function can(role: UserRole, action: Action, section: Section): boolean {
  if (role === UserRole.SUPERADMIN) {
    return true;
  }

  if (role === UserRole.CLIENT) {
    return false;
  }

  if (role === UserRole.ADMIN) {
    return true;
  }

  if (role === UserRole.INTERNAL) {
    if (section === "dashboard") {
      return action === "view";
    }
    if (section === "times") {
      return action === "view" || action === "create" || action === "update";
    }
    // Resto de secciones (clientes, proyectos, tareas, reportes, asistente,
    // usuarios, config, tarifas): sin acceso.
    return false;
  }

  return false;
}

/**
 * Un ADMIN no puede gestionar a otros ADMIN ni a SUPERADMIN; solo SUPERADMIN puede.
 */
export function canManageUser(
  actorRole: UserRole,
  targetRole: UserRole,
): boolean {
  if (actorRole === UserRole.SUPERADMIN) {
    return true;
  }
  if (actorRole === UserRole.ADMIN) {
    return targetRole === UserRole.INTERNAL || targetRole === UserRole.CLIENT;
  }
  return false;
}

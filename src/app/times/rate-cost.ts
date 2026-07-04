import { type Prisma, RateScope, RateStatus } from "@prisma/client";

/**
 * Tarifa tal y como la consume el formulario y la resolución de defecto.
 * `hourlyAmount` ya viene como número (el `Decimal` de Prisma se serializa en la
 * página antes de pasarlo al componente cliente) o `null` cuando el rol no puede
 * ver importes (decisión [13]: INTERNAL elige tarifa por nombre, sin €/h; el
 * importe no debe viajar en el payload al navegador).
 */
export type RateOption = {
  id: string;
  name: string;
  hourlyAmount: number | null;
  currency: string;
  scope: RateScope;
  status: RateStatus;
  isDefault: boolean;
  clientId: string | null;
  projectId: string | null;
};

/** Fila de tarifa tal y como la devuelve Prisma (importe como `Decimal`). */
type RateRow = {
  id: string;
  name: string;
  hourlyAmount: Prisma.Decimal;
  currency: string;
  scope: RateScope;
  status: RateStatus;
  isDefault: boolean;
  clientId: string | null;
  projectId: string | null;
};

/**
 * Serializa las tarifas de Prisma a `RateOption` para el form. Con
 * `includeAmounts: false` (roles sin permiso de costes) el importe se envía a
 * `null`: se elimina del payload, no solo de la UI.
 */
export const toRateOptions = (
  rates: RateRow[],
  includeAmounts = true,
): RateOption[] =>
  rates.map((rate) => ({
    id: rate.id,
    name: rate.name,
    hourlyAmount: includeAmounts ? Number(rate.hourlyAmount) : null,
    currency: rate.currency,
    scope: rate.scope,
    status: rate.status,
    isDefault: rate.isDefault,
    clientId: rate.clientId,
    projectId: rate.projectId,
  }));

/**
 * Tarifa sugerida por jerarquía proyecto → cliente → sistema.
 *
 * Solo considera tarifas `ACTIVE` y **únicamente** las marcadas como
 * predeterminadas (`isDefault`): devuelve la predeterminada del nivel más
 * específico que tenga una (proyecto → cliente → sistema). Si ningún nivel
 * aplicable tiene predeterminada, devuelve "" (no se preselecciona ninguna y el
 * usuario la elige a mano).
 */
export const resolveDefaultRateId = (
  rates: RateOption[],
  projectId: string | null,
  clientId: string | null,
): string => {
  const active = rates.filter(
    (rate) => rate.status === RateStatus.ACTIVE && rate.isDefault,
  );

  const chosen =
    (projectId &&
      active.find(
        (rate) =>
          rate.scope === RateScope.PROJECT && rate.projectId === projectId,
      )) ||
    (clientId &&
      active.find(
        (rate) => rate.scope === RateScope.CLIENT && rate.clientId === clientId,
      )) ||
    active.find((rate) => rate.scope === RateScope.SYSTEM);

  return chosen ? chosen.id : "";
};

/**
 * ¿La tarifa es aplicable a una tarea de este proyecto/cliente? Una tarifa
 * `SYSTEM` vale para cualquiera; una `CLIENT`/`PROJECT` solo para su cliente o
 * proyecto. Evita aplicar la tarifa de otro cliente a un registro.
 */
export const isRateInScope = (
  rate: { scope: RateScope; clientId: string | null; projectId: string | null },
  projectId: string | null,
  clientId: string | null,
): boolean =>
  rate.scope === RateScope.SYSTEM ||
  (rate.scope === RateScope.CLIENT && rate.clientId === clientId) ||
  (rate.scope === RateScope.PROJECT && rate.projectId === projectId);

/**
 * Coste estimado = (minutos / 60) × importe/hora, redondeado a 2 decimales.
 * Se devuelve como número; el servidor lo envuelve en `Prisma.Decimal` al
 * guardar el snapshot.
 */
export const estimatedCostFromMinutes = (
  durationMinutes: number,
  hourlyAmount: number,
): number => Math.round((durationMinutes / 60) * hourlyAmount * 100) / 100;

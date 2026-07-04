"use server";

import { Prisma, RateScope, RateStatus } from "@prisma/client";
import { redirect } from "next/navigation";

import { requireStaff } from "@/lib/auth-guards";
import { setFlash } from "@/lib/flash";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export type RateFormValues = {
  name: string;
  hourlyAmount: string;
  scope: string;
  status: string;
  clientId: string;
  projectId: string;
  isDefault: string;
};

export type RateFormState = {
  error?: string;
  values?: RateFormValues;
  nonce?: number;
};

const getString = (formData: FormData, field: string) => {
  const value = formData.get(field);
  return typeof value === "string" ? value.trim() : "";
};

const extractValues = (formData: FormData): RateFormValues => ({
  name: getString(formData, "name"),
  hourlyAmount: getString(formData, "hourlyAmount"),
  scope: getString(formData, "scope"),
  status: getString(formData, "status"),
  clientId: getString(formData, "clientId"),
  projectId: getString(formData, "projectId"),
  isDefault: getString(formData, "isDefault"),
});

const invalid = (values: RateFormValues, error: string): RateFormState => ({
  error,
  values,
  nonce: Date.now(),
});

const parseScope = (value: string): RateScope | null =>
  value === RateScope.SYSTEM ||
  value === RateScope.CLIENT ||
  value === RateScope.PROJECT
    ? value
    : null;

const parseStatus = (value: string): RateStatus | null =>
  value === RateStatus.ACTIVE || value === RateStatus.INACTIVE ? value : null;

type ValidatedInput = {
  name: string;
  hourlyAmount: number;
  scope: RateScope;
  status: RateStatus;
  clientId: string | null;
  projectId: string | null;
  isDefault: boolean;
};

/**
 * Filtro de las tarifas "hermanas" (mismo ámbito y propietario) entre las que
 * solo puede haber una predeterminada.
 */
const siblingDefaultWhere = (data: ValidatedInput) => {
  if (data.scope === RateScope.CLIENT) {
    return { scope: RateScope.CLIENT, clientId: data.clientId };
  }
  if (data.scope === RateScope.PROJECT) {
    return { scope: RateScope.PROJECT, projectId: data.projectId };
  }
  return { scope: RateScope.SYSTEM };
};

/**
 * Invariante [10.1]: el sistema debe conservar siempre una tarifa de ámbito
 * SYSTEM activa y predeterminada; sin ella el cronómetro guarda registros sin
 * coste. `countSystemDefault` la cuenta dentro de la transacción y
 * `LastSystemDefaultError` (centinela) revierte la operación que la dejaría a 0.
 */
const countSystemDefault = (tx: Prisma.TransactionClient) =>
  tx.rate.count({
    where: {
      scope: RateScope.SYSTEM,
      status: RateStatus.ACTIVE,
      isDefault: true,
    },
  });

class LastSystemDefaultError extends Error {}

const validate = async (
  values: RateFormValues,
): Promise<{ ok: true; data: ValidatedInput } | { ok: false; error: string }> => {
  if (!values.name) {
    return { ok: false, error: "El nombre es obligatorio." };
  }

  if (!values.hourlyAmount) {
    return { ok: false, error: "El importe por hora es obligatorio." };
  }
  const hourlyAmount = Number(values.hourlyAmount.replace(",", "."));
  if (!Number.isFinite(hourlyAmount) || hourlyAmount <= 0) {
    return {
      ok: false,
      error: "El importe por hora debe ser un número mayor que cero.",
    };
  }

  const scope = parseScope(values.scope);
  if (!scope) {
    return { ok: false, error: "El ámbito seleccionado no es válido." };
  }

  const status = parseStatus(values.status);
  if (!status) {
    return { ok: false, error: "El estado seleccionado no es válido." };
  }

  // El ámbito decide a qué entidad se vincula la tarifa.
  let clientId: string | null = null;
  let projectId: string | null = null;

  if (scope === RateScope.CLIENT) {
    if (!values.clientId) {
      return {
        ok: false,
        error: "Para una tarifa de cliente, selecciona el cliente.",
      };
    }
    const client = await prisma.client.findUnique({
      where: { id: values.clientId },
      select: { id: true },
    });
    if (!client) {
      return { ok: false, error: "El cliente seleccionado no existe." };
    }
    clientId = client.id;
  } else if (scope === RateScope.PROJECT) {
    if (!values.projectId) {
      return {
        ok: false,
        error: "Para una tarifa de proyecto, selecciona el proyecto.",
      };
    }
    const project = await prisma.project.findUnique({
      where: { id: values.projectId },
      select: { id: true },
    });
    if (!project) {
      return { ok: false, error: "El proyecto seleccionado no existe." };
    }
    projectId = project.id;
  }

  return {
    ok: true,
    data: {
      name: values.name,
      hourlyAmount,
      scope,
      status,
      clientId,
      projectId,
      isDefault: values.isDefault === "true",
    },
  };
};

export const createRate = async (
  _prev: RateFormState,
  formData: FormData,
): Promise<RateFormState> => {
  const session = await requireStaff();
  const values = extractValues(formData);

  if (!can(session.user.role, "create", "rates")) {
    return invalid(values, "No tienes permisos para gestionar tarifas.");
  }

  const validation = await validate(values);
  if (!validation.ok) {
    return invalid(values, validation.error);
  }
  const { data } = validation;

  await prisma.$transaction(async (tx) => {
    // Auto-marcado [10.1]: si se crea la primera tarifa de sistema y no hay
    // ninguna predeterminada activa, esta queda como predeterminada para
    // garantizar que el sistema siempre tenga una.
    let toCreate = data;
    if (
      data.scope === RateScope.SYSTEM &&
      !data.isDefault &&
      data.status === RateStatus.ACTIVE &&
      (await countSystemDefault(tx)) === 0
    ) {
      toCreate = { ...data, isDefault: true };
    }

    // Solo una predeterminada por ámbito: al marcar esta, se desmarcan las demás.
    if (toCreate.isDefault) {
      await tx.rate.updateMany({
        where: siblingDefaultWhere(toCreate),
        data: { isDefault: false },
      });
    }
    await tx.rate.create({ data: toCreate });
  });

  await setFlash("success", "Tarifa creada correctamente.");
  redirect("/rates");
};

export const updateRate = async (
  _prev: RateFormState,
  formData: FormData,
): Promise<RateFormState> => {
  const session = await requireStaff();
  const values = extractValues(formData);
  const rateId = getString(formData, "rateId");

  if (!can(session.user.role, "update", "rates")) {
    return invalid(values, "No tienes permisos para gestionar tarifas.");
  }

  if (!rateId) {
    return invalid(values, "No se ha indicado la tarifa a editar.");
  }

  const validation = await validate(values);
  if (!validation.ok) {
    return invalid(values, validation.error);
  }

  const current = await prisma.rate.findUnique({
    where: { id: rateId },
    select: { id: true, scope: true, status: true, isDefault: true },
  });
  if (!current) {
    return invalid(values, "La tarifa indicada no existe.");
  }
  const { data } = validation;

  // Solo importa el invariante si esta tarifa contaba como la predeterminada de
  // sistema (activa); así no se bloquean ediciones de tarifas ajenas cuando el
  // sistema ya estuviera sin predeterminada (ese estado lo cubre el banner).
  const wasSystemDefault =
    current.scope === RateScope.SYSTEM &&
    current.status === RateStatus.ACTIVE &&
    current.isDefault;

  try {
    await prisma.$transaction(async (tx) => {
      // Solo una predeterminada por ámbito: al marcar esta, se desmarcan las demás.
      if (data.isDefault) {
        await tx.rate.updateMany({
          where: { ...siblingDefaultWhere(data), NOT: { id: rateId } },
          data: { isDefault: false },
        });
      }
      await tx.rate.update({ where: { id: rateId }, data });

      if (wasSystemDefault && (await countSystemDefault(tx)) === 0) {
        throw new LastSystemDefaultError();
      }
    });
  } catch (error) {
    if (error instanceof LastSystemDefaultError) {
      return invalid(
        values,
        "No puedes dejar el sistema sin una tarifa predeterminada activa. Marca otra tarifa de sistema como predeterminada antes de este cambio.",
      );
    }
    throw error;
  }

  await setFlash("success", "Tarifa actualizada correctamente.");
  redirect("/rates");
};

export const deleteRate = async (formData: FormData) => {
  const session = await requireStaff();
  const rateId = getString(formData, "rateId");

  if (!can(session.user.role, "delete", "rates")) {
    await setFlash("error", "No tienes permisos para eliminar tarifas.");
    redirect("/rates");
  }

  if (!rateId) {
    await setFlash("error", "No se ha indicado la tarifa a eliminar.");
    redirect("/rates");
  }

  const target = await prisma.rate.findUnique({
    where: { id: rateId },
    select: { id: true, scope: true, status: true, isDefault: true },
  });
  if (!target) {
    await setFlash("error", "La tarifa indicada no existe.");
    redirect("/rates");
  }

  const wasSystemDefault =
    target.scope === RateScope.SYSTEM &&
    target.status === RateStatus.ACTIVE &&
    target.isDefault;

  // TimeEntry.rateId usa onDelete: SetNull (el coste vive como snapshot), así que
  // borrar una tarifa solo desvincula los registros: el borrado es siempre seguro.
  // Se bloquea, eso sí, borrar la última predeterminada de sistema [10.1].
  try {
    await prisma.$transaction(async (tx) => {
      await tx.rate.delete({ where: { id: rateId } });
      if (wasSystemDefault && (await countSystemDefault(tx)) === 0) {
        throw new LastSystemDefaultError();
      }
    });
  } catch (error) {
    if (error instanceof LastSystemDefaultError) {
      await setFlash(
        "error",
        "No puedes eliminar la única tarifa predeterminada de sistema. Designa otra antes de eliminarla.",
      );
      redirect("/rates");
    }
    throw error;
  }

  await setFlash("success", "Tarifa eliminada correctamente.");
  redirect("/rates");
};

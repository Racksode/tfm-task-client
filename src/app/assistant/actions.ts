"use server";

import { AiUsageStatus, AiUsageType, RateStatus } from "@prisma/client";

import { interpretTimeInstruction } from "@/lib/ai";
import { requireStaff } from "@/lib/auth-guards";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { createTimeEntry } from "@/app/times/actions";
import { resolveDefaultRateId, toRateOptions } from "@/app/times/rate-cost";

/** Tarea candidata resuelta contra la BD para la propuesta. */
export type AssistantMatch = {
  taskId: string;
  /** «Tarea — Proyecto — Cliente», para el selector de la propuesta. */
  label: string;
};

export type AssistantProposal = {
  minutes: number;
  /** `YYYY-MM-DD` (por defecto, hoy). */
  workDate: string;
  taskQuery: string;
  clientQuery: string | null;
  matches: AssistantMatch[];
  model: string;
  simulated: boolean;
};

export type AssistantState = {
  phase: "input" | "proposal";
  error?: string;
  info?: string;
  /** Instrucción original, para conservarla en el formulario y como traza. */
  instruction: string;
  /** Id del `AiUsage` de la interpretación (para revisar/descartar). */
  usageId?: string;
  proposal?: AssistantProposal;
  nonce?: number;
};

const getString = (formData: FormData, field: string) => {
  const value = formData.get(field);
  return typeof value === "string" ? value.trim() : "";
};

/** `YYYY-MM-DD` de hoy en hora local (coherente con los formularios de tiempos). */
const todayIsoLocal = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

const fail = (state: AssistantState, error: string): AssistantState => ({
  ...state,
  error,
  nonce: Date.now(),
});

const interpret = async (
  session: Awaited<ReturnType<typeof requireStaff>>,
  instruction: string,
): Promise<AssistantState> => {
  const base: AssistantState = { phase: "input", instruction };

  if (!instruction) {
    return fail(base, "Escribe una instrucción para interpretar.");
  }

  const todayIso = todayIsoLocal();

  let result;
  try {
    result = await interpretTimeInstruction(instruction, todayIso);
  } catch {
    // La interpretación falló (API caída, respuesta no válida…): se deja traza.
    await prisma.aiUsage.create({
      data: {
        type: AiUsageType.NATURAL_LANGUAGE_INTERPRETATION,
        requesterId: session.user.id,
        inputSummary: `Instrucción: «${instruction.slice(0, 280)}»`,
        status: AiUsageStatus.ERROR,
      },
    });
    return fail(
      base,
      "No se ha podido interpretar la instrucción. Inténtalo de nuevo.",
    );
  }

  const usage = await prisma.aiUsage.create({
    data: {
      type: AiUsageType.NATURAL_LANGUAGE_INTERPRETATION,
      requesterId: session.user.id,
      inputSummary: result.inputSummary,
      outputSummary: result.outputSummary,
      status: AiUsageStatus.GENERATED,
    },
  });

  if (!result.supported) {
    return fail(
      base,
      "El asistente solo admite registrar tiempo en una tarea. Ejemplo: Registra 1 hora y 30 minutos en la tarea “Revisión formulario contacto” del cliente Virtual Enjoy.",
    );
  }
  if (!result.taskQuery) {
    return fail(
      base,
      "No se ha identificado la tarea. Indícala entre comillas, p. ej. “Revisión formulario contacto”.",
    );
  }
  if (!result.minutes) {
    return fail(
      base,
      "No se ha podido deducir la duración. Indícala, p. ej. «1 hora y 30 minutos».",
    );
  }

  const tasks = await prisma.task.findMany({
    where: {
      title: { contains: result.taskQuery, mode: "insensitive" },
      ...(result.clientQuery
        ? {
            project: {
              client: {
                name: { contains: result.clientQuery, mode: "insensitive" },
              },
            },
          }
        : {}),
    },
    select: {
      id: true,
      title: true,
      project: { select: { name: true, client: { select: { name: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  if (tasks.length === 0) {
    return fail(
      base,
      `No se ha encontrado ninguna tarea que coincida con «${result.taskQuery}»${
        result.clientQuery ? ` del cliente «${result.clientQuery}»` : ""
      }.`,
    );
  }

  return {
    phase: "proposal",
    instruction,
    usageId: usage.id,
    proposal: {
      minutes: result.minutes,
      workDate: result.workDate ?? todayIso,
      taskQuery: result.taskQuery,
      clientQuery: result.clientQuery,
      matches: tasks.map((task) => ({
        taskId: task.id,
        label: `${task.title} — ${task.project.name} — ${task.project.client.name}`,
      })),
      model: result.model,
      simulated: result.simulated,
    },
    nonce: Date.now(),
  };
};

/** Carga el `AiUsage` solo si es del solicitante y de este tipo (propiedad). */
const findOwnUsage = async (usageId: string, requesterId: string) => {
  if (!usageId) {
    return null;
  }
  const usage = await prisma.aiUsage.findUnique({
    where: { id: usageId },
    select: { id: true, requesterId: true, type: true, status: true },
  });
  if (
    !usage ||
    usage.requesterId !== requesterId ||
    usage.type !== AiUsageType.NATURAL_LANGUAGE_INTERPRETATION
  ) {
    return null;
  }
  return usage;
};

const confirm = async (
  session: Awaited<ReturnType<typeof requireStaff>>,
  formData: FormData,
): Promise<AssistantState> => {
  const instruction = getString(formData, "instruction");
  const base: AssistantState = { phase: "input", instruction };

  if (!can(session.user.role, "create", "times")) {
    return fail(base, "No tienes permisos para registrar tiempo.");
  }

  const usage = await findOwnUsage(
    getString(formData, "usageId"),
    session.user.id,
  );
  if (!usage) {
    return fail(base, "La propuesta ya no es válida. Interpreta de nuevo.");
  }

  const taskId = getString(formData, "taskId");
  const minutes = Number(getString(formData, "minutes"));
  const workDate = getString(formData, "workDate");
  if (!taskId || !Number.isInteger(minutes) || minutes <= 0 || !workDate) {
    return fail(base, "La propuesta está incompleta. Interpreta de nuevo.");
  }

  // Tarifa por defecto de la jerarquía proyecto→cliente→sistema, como sugiere
  // el formulario de /times/new (createTimeEntry revalida ámbito y congela el
  // snapshot de coste).
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { project: { select: { id: true, clientId: true } } },
  });
  if (!task) {
    return fail(base, "La tarea propuesta ya no existe. Interpreta de nuevo.");
  }
  const rates = await prisma.rate.findMany({
    where: { status: RateStatus.ACTIVE },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      hourlyAmount: true,
      currency: true,
      scope: true,
      status: true,
      isDefault: true,
      clientId: true,
      projectId: true,
    },
  });
  const rateId = resolveDefaultRateId(
    toRateOptions(rates),
    task.project.id,
    task.project.clientId,
  );

  // Consumo atómico de la propuesta: solo prospera una transición
  // GENERATED→REVIEWED, de modo que un reenvío de la misma propuesta (doble
  // submit, dos pestañas, back+resubmit) no vuelva a crear el registro. Si la
  // creación falla se revierte a GENERATED más abajo para permitir reintentar.
  const consumed = await prisma.aiUsage.updateMany({
    where: { id: usage.id, status: AiUsageStatus.GENERATED },
    data: { status: AiUsageStatus.REVIEWED, reviewedAt: new Date() },
  });
  if (consumed.count === 0) {
    return fail(base, "La propuesta ya se ha utilizado. Interpreta de nuevo.");
  }

  const entryData = new FormData();
  entryData.set("taskId", taskId);
  entryData.set("workDate", workDate);
  entryData.set("mode", "duration");
  entryData.set("durationHours", String(Math.floor(minutes / 60)));
  entryData.set("durationMinutes", String(minutes % 60));
  entryData.set("description", `Registrado con el Asistente IA: «${instruction.slice(0, 400)}»`);
  entryData.set("rateId", rateId);

  // En éxito, createTimeEntry pone el flash y redirige a /times (lanza
  // NEXT_REDIRECT, que debe propagarse); solo se sigue aquí si hubo error.
  const result = await createTimeEntry({}, entryData);

  await prisma.aiUsage.update({
    where: { id: usage.id },
    data: { status: AiUsageStatus.GENERATED, reviewedAt: null },
  });
  return fail(base, result.error ?? "No se ha podido registrar el tiempo.");
};

const discard = async (
  session: Awaited<ReturnType<typeof requireStaff>>,
  formData: FormData,
): Promise<AssistantState> => {
  const instruction = getString(formData, "instruction");
  const usage = await findOwnUsage(
    getString(formData, "usageId"),
    session.user.id,
  );
  // Solo se descarta una propuesta aún sin consumir; así un descarte reenviado
  // no reescribe una traza ya REVIEWED (cuyo registro sí se creó) ni una ya
  // DISCARDED.
  if (usage) {
    await prisma.aiUsage.updateMany({
      where: { id: usage.id, status: AiUsageStatus.GENERATED },
      data: { status: AiUsageStatus.DISCARDED },
    });
  }
  return {
    phase: "input",
    instruction,
    info: "Propuesta descartada. No se ha registrado nada.",
    nonce: Date.now(),
  };
};

/**
 * Acción única del asistente; el campo `intent` del formulario decide el paso
 * (interpretar → confirmar/descartar). Nada se ejecuta sin confirmación.
 */
export const assistantAction = async (
  _prev: AssistantState,
  formData: FormData,
): Promise<AssistantState> => {
  const session = await requireStaff();
  const intent = getString(formData, "intent");

  if (!can(session.user.role, "view", "assistant")) {
    return fail(
      { phase: "input", instruction: "" },
      "No tienes acceso al asistente.",
    );
  }

  if (intent === "confirm") {
    return confirm(session, formData);
  }
  if (intent === "discard") {
    return discard(session, formData);
  }
  return interpret(session, getString(formData, "instruction"));
};

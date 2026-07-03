"use client";

import { Check, Sparkles, X } from "lucide-react";
import { useActionState } from "react";

import { formatDuration } from "@/app/times/status";
import { AlertBanner } from "@/components/feedback/alert-banner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { getSectionAccent } from "@/lib/section-config";
import { cn } from "@/lib/utils";

import { type AssistantState, assistantAction } from "./actions";

const EXAMPLE =
  "Registra 1 hora y 30 minutos en la tarea “Revisión formulario contacto” del cliente Virtual Enjoy";

/** «dd/mm/aaaa» a partir de una fecha `YYYY-MM-DD`. */
const formatIsoDate = (iso: string) => {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
};

export function AssistantForm({ dismissMs = 5000 }: { dismissMs?: number }) {
  const [state, formAction, pending] = useActionState<AssistantState, FormData>(
    assistantAction,
    { phase: "input", instruction: "" },
  );

  const accent = cn("border-l-4", getSectionAccent("assistant"));
  const proposal = state.phase === "proposal" ? state.proposal : undefined;

  return (
    <form action={formAction} className="grid gap-4">
      {state.error ? (
        <AlertBanner
          key={state.nonce}
          type="error"
          message={state.error}
          dismissMs={dismissMs}
        />
      ) : null}
      {state.info ? (
        <AlertBanner
          key={state.nonce}
          type="info"
          message={state.info}
          dismissMs={dismissMs}
        />
      ) : null}

      <Card className={accent}>
        <CardHeader>
          <CardTitle>Instrucción en lenguaje natural</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <p className="text-sm text-muted-foreground">
            Escribe qué tiempo quieres registrar y en qué tarea; el asistente
            devuelve una propuesta que deberás confirmar antes de ejecutarse.
            Ejemplo: <span className="italic">{EXAMPLE}</span>.
          </p>
          <div className="grid gap-2">
            <Label htmlFor="instruction">Instrucción</Label>
            <Input
              id="instruction"
              name="instruction"
              defaultValue={state.instruction}
              placeholder={EXAMPLE}
              maxLength={400}
              readOnly={Boolean(proposal)}
              className={proposal ? "bg-muted" : undefined}
            />
          </div>
          {!proposal ? (
            <div>
              <Button type="submit" name="intent" value="interpret" disabled={pending}>
                <Sparkles className="size-4" />
                {pending ? "Interpretando…" : "Interpretar"}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {proposal ? (
        <Card className={accent}>
          <CardHeader>
            <CardTitle>Propuesta del asistente</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <input type="hidden" name="usageId" value={state.usageId ?? ""} />
            <input type="hidden" name="minutes" value={proposal.minutes} />
            <input type="hidden" name="workDate" value={proposal.workDate} />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2 sm:col-span-2">
                <Label htmlFor="taskId">
                  Tarea{" "}
                  {proposal.matches.length > 1
                    ? `(${proposal.matches.length} coincidencias, elige una)`
                    : ""}
                </Label>
                <Select id="taskId" name="taskId" defaultValue={proposal.matches[0].taskId}>
                  {proposal.matches.map((match) => (
                    <option key={match.taskId} value={match.taskId}>
                      {match.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="grid gap-1">
                <span className="text-xs uppercase tracking-wide text-muted-foreground">
                  Acción
                </span>
                <span className="text-sm">Registrar tiempo</span>
              </div>
              <div className="grid gap-1">
                <span className="text-xs uppercase tracking-wide text-muted-foreground">
                  Duración
                </span>
                <span className="text-sm">{formatDuration(proposal.minutes)}</span>
              </div>
              <div className="grid gap-1">
                <span className="text-xs uppercase tracking-wide text-muted-foreground">
                  Fecha
                </span>
                <span className="text-sm">{formatIsoDate(proposal.workDate)}</span>
              </div>
              <div className="grid gap-1">
                <span className="text-xs uppercase tracking-wide text-muted-foreground">
                  Interpretado por
                </span>
                <span className="text-sm">
                  {proposal.simulated ? "Intérprete simulado (sin API key)" : proposal.model}
                </span>
              </div>
            </div>

            <p className="text-sm text-muted-foreground">
              Se aplicará la tarifa predeterminada del proyecto/cliente, como al
              registrar tiempo a mano. Nada se guarda hasta que confirmes.
            </p>

            <div className="flex gap-2">
              <Button type="submit" name="intent" value="confirm" disabled={pending}>
                <Check className="size-4" />
                {pending ? "Registrando…" : "Confirmar y registrar"}
              </Button>
              <Button
                type="submit"
                name="intent"
                value="discard"
                variant="outline"
                disabled={pending}
              >
                <X className="size-4" />
                Descartar
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </form>
  );
}

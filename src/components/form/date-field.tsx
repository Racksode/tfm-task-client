"use client";

import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import { es } from "react-day-picker/locale";

import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { formatSpanishDateInput, parseSpanishDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

type DateFieldProps = {
  id?: string;
  name: string;
  /** Valor inicial en formato `dd/mm/aaaa` (o "" para vacío). */
  defaultValue?: string;
  required?: boolean;
  className?: string;
  "aria-label"?: string;
};

/** Reconstruye `dd/mm/aaaa` a partir de solo los dígitos tecleados. */
const maskDate = (raw: string): string => {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

/**
 * Campo de fecha con **máscara dd/mm/aaaa** (las barras se insertan solas al
 * teclear), **validación en vivo** (fecha imposible o incompleta → borde de
 * error vía `aria-invalid`) y **calendario desplegable** (react-day-picker en
 * un Popover; elegir un día rellena el campo). Sustituye al `<input
 * type="date">` nativo, cuyo comportamiento al teclear varía por navegador/SO.
 *
 * El input visible es el campo del formulario (`name`): envía el string
 * `dd/mm/aaaa`, que valida el servidor con `parseSpanishDate` (autoridad).
 * El estado inicial viene de `defaultValue`, así que el reset por `key` del
 * formulario (patrón `nonce`) sigue funcionando.
 */
export function DateField({
  id,
  name,
  defaultValue,
  required,
  className,
  "aria-label": ariaLabel,
}: DateFieldProps) {
  const [text, setText] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);

  const parsed = parseSpanishDate(text);
  const invalid = text.trim() !== "" && !parsed;

  const currentYear = new Date().getFullYear();

  return (
    <div className={cn("relative", className)}>
      <Input
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/aaaa"
        maxLength={10}
        value={text}
        onChange={(event) => setText(maskDate(event.target.value))}
        required={required}
        aria-invalid={invalid || undefined}
        aria-label={ariaLabel}
        className="pr-9"
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Abrir calendario"
            className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
          >
            <CalendarIcon className="size-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto p-0">
          <Calendar
            mode="single"
            locale={es}
            captionLayout="dropdown"
            className="[--cell-size:--spacing(8)]"
            startMonth={new Date(currentYear - 10, 0)}
            endMonth={new Date(currentYear + 10, 11)}
            selected={parsed ?? undefined}
            defaultMonth={parsed ?? undefined}
            onSelect={(day) => {
              setText(formatSpanishDateInput(day ?? null));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

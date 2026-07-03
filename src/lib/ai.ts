import Anthropic from "@anthropic-ai/sdk";

/**
 * Integración de IA para los resúmenes de reporte. Es **enchufable**: si hay
 * `ANTHROPIC_API_KEY` se llama a la API de Claude; si no, se genera un resumen
 * **simulado** por plantilla, para que la app funcione (y se pueda demostrar)
 * sin key. El modelo se configura con `AI_MODEL` (por defecto Haiku 4.5).
 */

const DEFAULT_MODEL = "claude-haiku-4-5";

/** Tarea trabajada en el periodo, con sus notas internas y minutos. */
export type SummaryTask = {
  title: string;
  descriptions: string[];
  minutes: number;
};

export type SummaryInput = {
  clientName: string;
  projectName: string | null;
  periodStart: Date;
  periodEnd: Date;
  totalHours: number;
  tasks: SummaryTask[];
};

export type SummaryResult = {
  /** Texto del resumen orientado al cliente. */
  text: string;
  /** Modelo usado, o "simulado" si no había API key. */
  model: string;
  /** true si se generó por plantilla (sin llamada a la IA). */
  simulated: boolean;
  /** Resumen breve de la entrada (para la traza `AiUsage`). */
  inputSummary: string;
};

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("es-ES", { dateStyle: "long" }).format(date);

const formatHours = (hours: number) =>
  new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 }).format(hours);

/** Texto compacto con las tareas y notas, común a la IA y al simulado. */
const buildTaskLines = (tasks: SummaryTask[]) =>
  tasks
    .map((task) => {
      const notes = task.descriptions.filter(Boolean).join(" ");
      const hours = formatHours(task.minutes / 60);
      return `- ${task.title} (${hours} h)${notes ? `: ${notes}` : ""}`;
    })
    .join("\n");

const buildInputSummary = (input: SummaryInput) => {
  const scope = input.projectName
    ? `${input.clientName} / ${input.projectName}`
    : input.clientName;
  return `Reporte ${scope}, ${formatDate(input.periodStart)}–${formatDate(
    input.periodEnd,
  )}, ${input.tasks.length} tareas, ${formatHours(input.totalHours)} h`;
};

const SYSTEM_PROMPT = `Eres un asistente que redacta resúmenes profesionales del trabajo realizado para un cliente, a partir de notas técnicas internas.

Reglas:
- Escribe en español, con un tono profesional, claro y orientado al cliente (no excesivamente técnico).
- Resume el trabajo del periodo en uno o dos párrafos; no uses listas ni encabezados.
- Básate únicamente en las notas proporcionadas; no inventes trabajo que no aparezca.
- No incluyas saludos, despedidas ni datos de contacto. Devuelve solo el texto del resumen.`;

/** Resumen de respaldo cuando no hay API key (sin coste, sin red). */
const simulatedSummary = (input: SummaryInput): string => {
  const scope = input.projectName
    ? `del proyecto «${input.projectName}» para ${input.clientName}`
    : `para ${input.clientName}`;
  const titles = input.tasks.map((task) => task.title);
  const list =
    titles.length > 0
      ? titles.slice(0, -1).join(", ") +
        (titles.length > 1 ? ` y ${titles[titles.length - 1]}` : titles[0])
      : "diversas tareas";
  return `Durante el periodo comprendido entre el ${formatDate(
    input.periodStart,
  )} y el ${formatDate(input.periodEnd)} se han dedicado ${formatHours(
    input.totalHours,
  )} horas de trabajo ${scope}. Las actuaciones realizadas se han centrado en ${list}. El detalle de cada actuación y el tiempo invertido se recoge en el presente reporte.`;
};

/**
 * Genera el resumen del reporte. Lanza si la API responde sin texto; el llamante
 * (server action) captura el error y registra el `AiUsage` como `ERROR`.
 */
export const generateProfessionalSummary = async (
  input: SummaryInput,
): Promise<SummaryResult> => {
  const inputSummary = buildInputSummary(input);

  if (!process.env.ANTHROPIC_API_KEY) {
    return {
      text: simulatedSummary(input),
      model: "simulado",
      simulated: true,
      inputSummary,
    };
  }

  const model = process.env.AI_MODEL || DEFAULT_MODEL;
  const client = new Anthropic();

  const scope = input.projectName
    ? `${input.clientName} — proyecto ${input.projectName}`
    : input.clientName;
  const userContent = `Cliente: ${scope}
Periodo: ${formatDate(input.periodStart)} a ${formatDate(input.periodEnd)}
Total de horas: ${formatHours(input.totalHours)}

Notas internas por tarea:
${buildTaskLines(input.tasks) || "(sin notas)"}

Redacta el resumen del trabajo realizado para el cliente.`;

  const response = await client.messages.create({
    model,
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userContent }],
  });

  const text = response.content
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("\n")
    .trim();

  if (!text) {
    throw new Error("La IA no devolvió texto para el resumen.");
  }

  return { text, model, simulated: false, inputSummary };
};

/* -------------------------------------------------------------------------- */
/* Interpretación de instrucciones en lenguaje natural (PoC, docs/05 §2.3)     */
/* -------------------------------------------------------------------------- */

/** Propuesta estructurada extraída de la instrucción. */
export type InstructionProposal = {
  /** true si la instrucción se reconoce como «registrar tiempo». */
  supported: boolean;
  /** Texto con el que buscar la tarea (p. ej. lo entrecomillado). */
  taskQuery: string | null;
  /** Nombre del cliente mencionado, si lo hay. */
  clientQuery: string | null;
  /** Duración propuesta en minutos. */
  minutes: number | null;
  /** Fecha propuesta `YYYY-MM-DD`, o null (= hoy). */
  workDate: string | null;
};

export type InterpretationResult = InstructionProposal & {
  model: string;
  simulated: boolean;
  /** Resúmenes breves de entrada/salida para la traza `AiUsage`. */
  inputSummary: string;
  outputSummary: string;
};

const INTERPRET_SYSTEM_PROMPT = `Eres el intérprete de instrucciones de una aplicación interna de gestión de tiempos. Recibes una instrucción en español y debes devolver ÚNICAMENTE un objeto JSON, sin explicaciones ni marcado, con esta forma exacta:

{"accion":"registrar_tiempo"|"no_soportada","tarea":string|null,"cliente":string|null,"minutos":number|null,"fecha":"YYYY-MM-DD"|null}

Reglas:
- La única acción soportada es registrar tiempo trabajado en una tarea. Cualquier otra petición (crear tareas, consultar horas, borrar, etc.) → "accion":"no_soportada" y el resto null.
- "tarea": el nombre o fragmento de la tarea mencionada (sin comillas). "cliente": el nombre del cliente si se menciona, o null.
- "minutos": la duración total en minutos (p. ej. «1 hora y media» → 90). Si no se indica duración → null.
- "fecha": solo si la instrucción la menciona (explícita o relativa como «ayer»), resuelta a partir de la fecha de hoy que se te indica; si no se menciona → null.
- No inventes datos que no estén en la instrucción.`;

/** `YYYY-MM-DD` local con desplazamiento de días sobre una fecha base ISO. */
const shiftIsoDate = (iso: string, days: number): string => {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

/**
 * Intérprete de respaldo sin API key (sin coste, sin red). Cubre el patrón del
 * ejemplo de docs/05 §2.3: duración («2 h», «90 minutos», «1 hora y media»),
 * tarea entre comillas, cliente tras «cliente …» y fecha «hoy»/«ayer» o
 * `dd/mm/aaaa`. Instrucciones más libres requieren la IA real.
 */
const simulatedInterpretation = (
  instruction: string,
  todayIso: string,
): InstructionProposal => {
  const taskMatch = instruction.match(/["«'“]([^"»'”]+)["»'”]/);
  const taskQuery = taskMatch ? taskMatch[1].trim() : null;

  // Se detiene la captura del cliente antes de la fecha (relativa «hoy»/«ayer»/
  // «anteayer», «el 03/07/2026» o una fecha suelta), para no arrastrarla al
  // nombre y dejar sin candidatos la búsqueda en BD. Los tokens relativos deben
  // coincidir con los que resuelve el parser de fecha de abajo.
  const clientMatch = instruction.match(
    /cliente\s+(.+?)(?=[,.;:"«]|\s+(?:hoy|ayer|anteayer)\b|\s+el\s+(?:día|\d)|\s+\d{1,2}[/-]\d{1,2}[/-]\d{4}|$)/i,
  );
  const clientQuery = clientMatch ? clientMatch[1].trim() : null;

  let minutes: number | null = null;
  const hourMatch = instruction.match(
    /(\d+)\s*h(?:oras?)?(?:\s*y\s*(?:(\d+)\s*min(?:utos?)?|(media)))?/i,
  );
  const minuteMatch = instruction.match(/(\d+)\s*min(?:utos?)?/i);
  if (hourMatch) {
    minutes =
      Number(hourMatch[1]) * 60 +
      (hourMatch[2] ? Number(hourMatch[2]) : hourMatch[3] ? 30 : 0);
  } else if (minuteMatch) {
    minutes = Number(minuteMatch[1]);
  }

  let workDate: string | null = null;
  const dateMatch = instruction.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dateMatch) {
    workDate = `${dateMatch[3]}-${dateMatch[2].padStart(2, "0")}-${dateMatch[1].padStart(2, "0")}`;
  } else if (/\banteayer\b/i.test(instruction)) {
    workDate = shiftIsoDate(todayIso, -2);
  } else if (/\bayer\b/i.test(instruction)) {
    workDate = shiftIsoDate(todayIso, -1);
  } else if (/\bhoy\b/i.test(instruction)) {
    workDate = todayIso;
  }

  return {
    supported: taskQuery !== null && minutes !== null,
    taskQuery,
    clientQuery,
    minutes,
    workDate,
  };
};

const truncate = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

const buildInterpretationSummaries = (
  instruction: string,
  proposal: InstructionProposal,
) => ({
  inputSummary: truncate(`Instrucción: «${instruction}»`, 300),
  outputSummary: truncate(
    JSON.stringify({
      accion: proposal.supported ? "registrar_tiempo" : "no_soportada",
      tarea: proposal.taskQuery,
      cliente: proposal.clientQuery,
      minutos: proposal.minutes,
      fecha: proposal.workDate,
    }),
    300,
  ),
});

/**
 * Interpreta una instrucción en lenguaje natural y devuelve la propuesta
 * estructurada. Enchufable como el resumen: con `ANTHROPIC_API_KEY` llama a la
 * IA; sin ella usa el intérprete simulado. Lanza si la IA no devuelve un JSON
 * válido; el llamante registra el `AiUsage` como `ERROR`.
 */
export const interpretTimeInstruction = async (
  instruction: string,
  todayIso: string,
): Promise<InterpretationResult> => {
  if (!process.env.ANTHROPIC_API_KEY) {
    const proposal = simulatedInterpretation(instruction, todayIso);
    return {
      ...proposal,
      model: "simulado",
      simulated: true,
      ...buildInterpretationSummaries(instruction, proposal),
    };
  }

  const model = process.env.AI_MODEL || DEFAULT_MODEL;
  const client = new Anthropic();

  const response = await client.messages.create({
    model,
    max_tokens: 512,
    system: INTERPRET_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Fecha de hoy: ${todayIso}\nInstrucción: ${instruction}`,
      },
    ],
  });

  const text = response.content
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("\n")
    .trim()
    // Por robustez: si el modelo envuelve el JSON en un bloque de código.
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("La IA no devolvió un JSON válido para la instrucción.");
  }
  const raw = parsed as Record<string, unknown>;

  const minutes =
    typeof raw.minutos === "number" && Number.isFinite(raw.minutos)
      ? Math.round(raw.minutos)
      : null;
  const proposal: InstructionProposal = {
    supported: raw.accion === "registrar_tiempo",
    taskQuery: typeof raw.tarea === "string" && raw.tarea ? raw.tarea : null,
    clientQuery:
      typeof raw.cliente === "string" && raw.cliente ? raw.cliente : null,
    minutes: minutes && minutes > 0 ? minutes : null,
    workDate:
      typeof raw.fecha === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.fecha)
        ? raw.fecha
        : null,
  };

  return {
    ...proposal,
    model,
    simulated: false,
    ...buildInterpretationSummaries(instruction, proposal),
  };
};

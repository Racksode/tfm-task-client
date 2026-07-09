import { mkdir, copyFile, rm, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const BASE_URL = process.env.CAPTURAS_URL;
const ADMIN_EMAIL = process.env.CAPTURAS_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.CAPTURAS_ADMIN_PASSWORD;

if (!BASE_URL || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error(
    "Faltan variables de entorno: CAPTURAS_URL, CAPTURAS_ADMIN_EMAIL, CAPTURAS_ADMIN_PASSWORD",
  );
  process.exit(1);
}

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const NARRACION_DIR = path.join(ROOT, "scripts", "narracion");
const OUT_DIR = path.join(ROOT, "docs", "video");
const WORK_DIR = path.join(tmpdir(), `tfm-video-demo-${Date.now()}`);
const VIEWPORT = { width: 1920, height: 1080 };

const GUION = JSON.parse(await readFile(path.join(NARRACION_DIR, "guion.json"), "utf8"));
let DURACIONES;
try {
  DURACIONES = JSON.parse(await readFile(path.join(NARRACION_DIR, "duraciones.json"), "utf8"));
} catch {
  console.error(
    "Falta scripts/narracion/duraciones.json — ejecuta antes `node scripts/narracion/generar-audio.mjs`.",
  );
  process.exit(1);
}
const CAPTION_BY_ID = Object.fromEntries(GUION.map((s) => [s.id, s.caption]));

const pad2 = (n) => String(n).padStart(2, "0");
const todayDMY = () => {
  const d = new Date();
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
};
const firstOfMonthDMY = () => {
  const d = new Date();
  return `01/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
};
const now = new Date();
const timeSuffix = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
// Sufijo de fecha+hora(+segundos) en el nombre de cada entidad: si solo
// llevara la fecha, un segundo run el mismo día "reutilizaría"
// (getOrCreateId) el cliente/proyecto/tareas/tarifa del run anterior en vez
// de crearlos de nuevo, y los subtítulos de creación no llegarían a
// grabarse en el vídeo.
const runSuffix = `${todayDMY()} ${timeSuffix}`;
const emailSuffix = `${todayDMY().replaceAll("/", "-")}-${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;

const CLIENT_NAME = `Cliente Demo Vídeo (${runSuffix})`;
const PROJECT_NAME = `Web corporativa — Demo TFM (${runSuffix})`;
const TASK_A = `Diseño de la propuesta (${runSuffix})`;
const TASK_B = `Implementación del formulario de contacto (${runSuffix})`;
const RATE_NAME = `Tarifa Demo Vídeo (${runSuffix})`;
const CLIENT_USER_EMAIL = `cliente.demo.${emailSuffix}@example.com`;
const CLIENT_USER_PASSWORD = "DemoVideo123!";

const CAPTION_CSS = `
  #__demo_caption{position:fixed;left:0;right:0;bottom:0;z-index:999999;
    background:#1e293bf0;color:#fff;padding:16px 32px;
    font:600 22px/1.4 'Segoe UI',sans-serif;border-top:4px solid #0d9488;
    pointer-events:none;}
  #__demo_cursor{position:fixed;width:20px;height:20px;border-radius:50%;
    background:rgba(13,148,136,.85);border:2px solid #fff;z-index:1000000;
    pointer-events:none;transform:translate(-50%,-50%);}
`;

async function addOverlay(context) {
  await context.addInitScript(
    ({ css }) => {
      const inject = () => {
        const style = document.createElement("style");
        style.textContent = css;
        document.head.appendChild(style);
        const cap = document.createElement("div");
        cap.id = "__demo_caption";
        document.body.appendChild(cap);
        const cursor = document.createElement("div");
        cursor.id = "__demo_cursor";
        document.body.appendChild(cursor);
        window.addEventListener("mousemove", (e) => {
          cursor.style.left = `${e.clientX}px`;
          cursor.style.top = `${e.clientY}px`;
        });
      };
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", inject);
      } else {
        inject();
      }
    },
    { css: CAPTION_CSS },
  );
}

const SETTLE_MS = 300;
const BUFFER_MS = 400;

/**
 * Crea el controlador de subtítulos/narración para una grabación (una por
 * página). Cada `caption(id)` cierra primero el presupuesto de tiempo del
 * paso anterior (esperando lo que falte para que su narración termine antes
 * de cambiar de pantalla) y registra en `timeline` el instante exacto en que
 * aparece cada subtítulo, para poder sincronizar el audio después con
 * `ffmpeg adelay` sin depender de tiempos fijos a ciegas.
 */
function createCaptioner(page, pageStartTime) {
  let stepStart = null;
  let stepTargetMs = 0;
  const timeline = [];

  async function settleStep() {
    if (stepStart === null) return;
    const elapsed = Date.now() - stepStart;
    if (elapsed < stepTargetMs) {
      await page.waitForTimeout(stepTargetMs - elapsed);
    }
  }

  async function caption(id) {
    await settleStep();
    const text = CAPTION_BY_ID[id];
    if (!text) throw new Error(`Segmento de guion desconocido: ${id}`);
    await page
      .evaluate((t) => {
        const el = document.getElementById("__demo_caption");
        if (el) el.textContent = t;
      }, text)
      .catch(() => {});
    const now = Date.now();
    timeline.push({ id, atMs: now - pageStartTime });
    stepStart = now;
    stepTargetMs = (DURACIONES[id] ?? 900) + BUFFER_MS;
    await page.waitForTimeout(SETTLE_MS);
  }

  return { caption, finalize: settleStep, timeline };
}

async function moveTo(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 15 });
    await page.waitForTimeout(150);
  }
}

async function type(page, selector, value) {
  const locator = page.locator(selector);
  await moveTo(page, locator);
  await locator.click();
  await locator.fill(value);
  await page.waitForTimeout(200);
}

async function pick(page, selector, value) {
  const locator = page.locator(selector);
  await moveTo(page, locator);
  await locator.selectOption(value);
  await page.waitForTimeout(200);
}

async function click(page, locator) {
  await moveTo(page, locator);
  await locator.click();
}

async function clickText(page, text, opts = {}) {
  await click(page, page.getByRole("button", { name: text, ...opts }));
}

async function login(page, cap, captionId, email, password) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await cap.caption(captionId);
  await type(page, "#email", email);
  await type(page, "#password", password);
  await clickText(page, "Iniciar sesión");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 15000 });
  await page.waitForLoadState("networkidle");
}

async function findId(page, listUrl, hrefPrefix, rowText, { retries = 1, delayMs = 1500 } = {}) {
  for (let attempt = 0; attempt < retries; attempt++) {
    await page.goto(`${BASE_URL}${listUrl}`, { waitUntil: "networkidle" });
    const link = page.locator("tr", { hasText: rowText }).locator(`a[href^="${hrefPrefix}"]`).first();
    if (await link.count()) {
      const href = await link.getAttribute("href");
      if (href) return href.split("/").filter(Boolean).pop();
    }
    if (attempt < retries - 1) await page.waitForTimeout(delayMs);
  }
  return null;
}

/** Reutiliza la entidad si ya existe (por nombre); si no, la crea y espera a que aparezca. */
async function getOrCreateId(page, { listUrl, hrefPrefix, rowText, create }) {
  const existing = await findId(page, listUrl, hrefPrefix, rowText);
  if (existing) {
    console.log(`Reutilizando "${rowText}" (ya existía en la demo)`);
    return existing;
  }
  await create();
  const created = await findId(page, listUrl, hrefPrefix, rowText, { retries: 8, delayMs: 1500 });
  if (!created) throw new Error(`No se pudo crear/encontrar "${rowText}" en ${listUrl}`);
  return created;
}

async function recordAdminPart() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: { dir: path.join(WORK_DIR, "admin"), size: VIEWPORT },
  });
  await addOverlay(context);
  const page = await context.newPage();
  const pageStartTime = Date.now();
  const cap = createCaptioner(page, pageStartTime);

  await login(page, cap, "login-admin", ADMIN_EMAIL, ADMIN_PASSWORD);

  // 1. Cliente
  const clientId = await getOrCreateId(page, {
    listUrl: "/clients",
    hrefPrefix: "/clients/",
    rowText: CLIENT_NAME,
    create: async () => {
      await page.goto(`${BASE_URL}/clients/new`, { waitUntil: "networkidle" });
      await cap.caption("cliente");
      await type(page, "#name", CLIENT_NAME);
      await type(page, "#email", "contacto@demovideo-tfm.example.com");
      await type(page, "#phone", "600 111 222");
      await type(page, "#company", "Demo Vídeo TFM, S.L.");
      await clickText(page, "Grabar datos");
      await page.waitForURL("**/clients", { timeout: 20000 });
    },
  });

  // 2. Proyecto
  const projectId = await getOrCreateId(page, {
    listUrl: "/projects",
    hrefPrefix: "/projects/",
    rowText: PROJECT_NAME,
    create: async () => {
      await page.goto(`${BASE_URL}/projects/new`, { waitUntil: "networkidle" });
      await cap.caption("proyecto");
      await type(page, "#name", PROJECT_NAME);
      await pick(page, "#clientId", clientId);
      await type(page, "#startDate", todayDMY());
      await click(page, page.locator('input[type="checkbox"][name="visibleToClient"]'));
      await clickText(page, "Grabar datos");
      await page.waitForURL("**/projects", { timeout: 20000 });
    },
  });

  // 3-4. Tareas
  const taskAId = await getOrCreateId(page, {
    listUrl: "/tasks",
    hrefPrefix: "/tasks/",
    rowText: TASK_A,
    create: async () => {
      await page.goto(`${BASE_URL}/tasks/new`, { waitUntil: "networkidle" });
      await cap.caption("tareas");
      await type(page, "#title", TASK_A);
      await pick(page, "#projectId", projectId);
      await click(page, page.locator('input[type="checkbox"][name="visibleToClient"]'));
      await clickText(page, "Grabar datos");
      await page.waitForURL("**/tasks", { timeout: 20000 });
    },
  });

  const taskBId = await getOrCreateId(page, {
    listUrl: "/tasks",
    hrefPrefix: "/tasks/",
    rowText: TASK_B,
    create: async () => {
      await page.goto(`${BASE_URL}/tasks/new`, { waitUntil: "networkidle" });
      await type(page, "#title", TASK_B);
      await pick(page, "#projectId", projectId);
      await click(page, page.locator('input[type="checkbox"][name="visibleToClient"]'));
      await clickText(page, "Grabar datos");
      await page.waitForURL("**/tasks", { timeout: 20000 });
    },
  });

  // 5. Tarifa
  const rateId = await getOrCreateId(page, {
    listUrl: "/rates",
    hrefPrefix: "/rates/",
    rowText: RATE_NAME,
    create: async () => {
      await page.goto(`${BASE_URL}/rates/new`, { waitUntil: "networkidle" });
      await cap.caption("tarifa");
      await type(page, "#name", RATE_NAME);
      await type(page, "#hourlyAmount", "55");
      await pick(page, "#scope", "CLIENT");
      await pick(page, "#clientId", clientId);
      await click(page, page.locator('input[name="isDefault"]'));
      await clickText(page, "Crear tarifa");
      await page.waitForURL("**/rates", { timeout: 20000 });
    },
  });

  // 6. Cronómetro — tarea A
  await page.goto(`${BASE_URL}/times`, { waitUntil: "networkidle" });
  await cap.caption("cronometroA-start");
  await pick(page, "#st-project", projectId);
  await pick(page, "#st-task", taskAId);
  await clickText(page, "Iniciar cronómetro");
  await page.waitForURL(`**/tasks/${taskAId}`, { timeout: 15000 });
  await cap.caption("cronometroA-running");

  // 7. Cronómetro — tarea B (auto-stop de la A)
  await page.goto(`${BASE_URL}/tasks/${taskBId}`, { waitUntil: "networkidle" });
  await cap.caption("cronometroB-autostop");
  await clickText(page, "Iniciar cronómetro");
  await page.waitForLoadState("networkidle");
  await cap.caption("cronometroB-stop");
  await clickText(page, "Detener cronómetro");
  await page.waitForLoadState("networkidle");

  // 8. Registro manual de tiempo
  await page.goto(`${BASE_URL}/times/new`, { waitUntil: "networkidle" });
  await cap.caption("tiempoManual");
  await pick(page, "#projectId", projectId);
  await pick(page, "#task", taskAId);
  await type(page, "#workDate", todayDMY());
  await click(page, page.getByLabel("Por duración"));
  await type(page, "#durationHours", "1");
  await type(page, "#durationMinutes", "30");
  await pick(page, "#rateId", rateId);
  await type(page, "#description", "Revisión y ajustes de la propuesta con el cliente");
  await clickText(page, "Grabar tiempo");
  await page.waitForURL("**/times", { timeout: 15000 });
  await cap.caption("calculoHoras");

  // 9. Reporte
  await page.goto(`${BASE_URL}/reports/new`, { waitUntil: "networkidle" });
  await cap.caption("reporte");
  await pick(page, "#clientId", clientId);
  await pick(page, "#project", projectId);
  await type(page, "#periodStart", firstOfMonthDMY());
  await type(page, "#periodEnd", todayDMY());
  await click(page, page.locator('input[name="visibleToClient"]'));
  await clickText(page, "Crear reporte");
  await page.waitForURL("**/reports", { timeout: 15000 });
  const reportId = await findId(page, "/reports", "/reports/", CLIENT_NAME, {
    retries: 8,
    delayMs: 1500,
  });
  if (!reportId) throw new Error("No se encontró el reporte recién creado");

  await page.goto(`${BASE_URL}/reports/${reportId}`, { waitUntil: "networkidle" });
  const recalc = page.getByRole("button", { name: "Recalcular" });
  if (await recalc.count()) {
    await click(page, recalc);
    await page.waitForLoadState("networkidle");
  }
  await cap.caption("resumenIA-generar");
  await clickText(page, /Generar resumen \(IA\)/);
  await page.waitForLoadState("networkidle");
  await cap.caption("resumenIA-resultado");
  const markReviewed = page.getByRole("button", { name: "Marcar revisado" });
  if (await markReviewed.count()) {
    await click(page, markReviewed);
    await page.waitForLoadState("networkidle");
  }

  // 10. Usuario CLIENT para el portal
  const userExists = await findId(page, "/users", "/users/", CLIENT_USER_EMAIL);
  if (userExists) {
    console.log(`Reutilizando usuario "${CLIENT_USER_EMAIL}" (ya existía en la demo)`);
    await page.goto(`${BASE_URL}/users/${userExists}`, { waitUntil: "networkidle" });
    await cap.caption("usuarioCliente");
  } else {
    await page.goto(`${BASE_URL}/users/new`, { waitUntil: "networkidle" });
    await cap.caption("usuarioCliente");
    await type(page, "#name", "Cliente Demo Vídeo");
    await type(page, "#email", CLIENT_USER_EMAIL);
    await pick(page, "#role", "CLIENT");
    await pick(page, "#clientId", clientId);
    await type(page, "#password", CLIENT_USER_PASSWORD);
    await clickText(page, "Grabar datos");
    await page.waitForURL("**/users", { timeout: 15000 });
  }
  await cap.finalize();

  await context.close();
  const videoPath = await page.video().path();
  await browser.close();
  return { videoPath, clientId, projectId, taskAId, taskBId, reportId, timeline: cap.timeline };
}

async function recordClientPart({ reportId }) {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: { dir: path.join(WORK_DIR, "client"), size: VIEWPORT },
  });
  await addOverlay(context);
  const page = await context.newPage();
  const pageStartTime = Date.now();
  const cap = createCaptioner(page, pageStartTime);

  await login(page, cap, "login-cliente", CLIENT_USER_EMAIL, CLIENT_USER_PASSWORD);
  await page.goto(`${BASE_URL}/portal`, { waitUntil: "networkidle" });
  await cap.caption("portalAcceso");

  await cap.caption("portalReporte");
  const reportLink = page.getByRole("link", { name: "Ver reporte" }).first();
  if (await reportLink.count()) {
    await click(page, reportLink);
    await page.waitForLoadState("networkidle");
  } else {
    await page.goto(`${BASE_URL}/portal/reports/${reportId}`, { waitUntil: "networkidle" });
  }
  await cap.finalize();

  await context.close();
  const videoPath = await page.video().path();
  await browser.close();
  return { videoPath, timeline: cap.timeline };
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await mkdir(WORK_DIR, { recursive: true });

  console.log("Grabando parte 1/2 (ADMIN)…");
  const admin = await recordAdminPart();
  console.log("Parte ADMIN completada:", admin.videoPath);

  console.log("Grabando parte 2/2 (CLIENT)…");
  const clientPart = await recordClientPart(admin);
  console.log("Parte CLIENT completada:", clientPart.videoPath);

  const part1 = path.join(OUT_DIR, "demo-tfm-1-admin.webm");
  const part2 = path.join(OUT_DIR, "demo-tfm-2-cliente.webm");
  // copyFile en vez de rename: el directorio temporal y docs/video pueden
  // estar en unidades distintas (rename fallaría con EXDEV entre discos).
  await copyFile(admin.videoPath, part1);
  await copyFile(clientPart.videoPath, part2);
  console.log("Vídeo parte 1 (ADMIN):", part1);
  console.log("Vídeo parte 2 (CLIENTE):", part2);

  await writeFile(
    path.join(NARRACION_DIR, "timeline-admin.json"),
    JSON.stringify(admin.timeline, null, 2),
    "utf8",
  );
  await writeFile(
    path.join(NARRACION_DIR, "timeline-cliente.json"),
    JSON.stringify(clientPart.timeline, null, 2),
    "utf8",
  );
  console.log("Timelines guardados en scripts/narracion/timeline-*.json");

  await rm(WORK_DIR, { recursive: true, force: true });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

// Servidor del alta de vigilancia (/vigilar): tabla en D1 y emails.
//
// El cobro es un PLAN de suscripción de Mercado Pago creado a mano en el panel:
// un link fijo, igual para todos, sin referencia del pedido. Lo que une el pago
// con el alta es el navegador: guarda el token del alta antes de irse a pagar
// y, cuando MP lo devuelve con `preapproval_id`, llama a /api/vigilar/confirmar.
// Ahí se le pregunta a MP si esa suscripción está autorizada y es de este plan.
// Si el cliente paga desde otro dispositivo o cierra antes de volver, el alta
// queda `pendiente` y se cruza a mano contra el panel de MP.
//
// No escribe en el portal Vigilante: las marcas las carga el estudio después
// de ver el pago. Es un formulario público.
import type { D1Database } from '@/lib/server/checkout';
import { pesos, VIGILAR_PRECIO, type MarcaVigilada } from '@/lib/vigilar';

const FROM = 'UnaMarca <formulario@vigilante.unamarca.com.ar>';
const ADMIN_EMAIL = 'abogados@unamarca.com.ar';

export interface VigilarEnv {
  DB?: D1Database;
  RESEND_API_KEY?: string;
  MP_ACCESS_TOKEN?: string;
  /** Link del plan de suscripción (el `init_point` que da el panel de MP). */
  VIGILANCIA_PLAN_URL?: string;
}

export interface Alta {
  id: number;
  token: string;
  nombre: string;
  cuit: string;
  email: string;
  whatsapp: string;
  marcas: string;
  estado: 'pendiente' | 'suscripto';
  preapproval_id: string | null;
}

export function esc(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function nuevoToken(): string {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
}

/** El id del plan sale del propio link (`?preapproval_plan_id=…`). */
export function planId(url: string | undefined): string | null {
  if (!url) return null;
  try { return new URL(url).searchParams.get('preapproval_plan_id'); }
  catch { return null; }
}

/** Sólo se manda al cliente a un link de Mercado Pago, nunca a otro lado. */
export function linkDePago(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const ok = u.protocol === 'https:' &&
      (/(^|\.)mercadopago\.com(\.ar)?$/.test(u.hostname) || u.hostname === 'mpago.la');
    return ok ? u.toString() : null;
  } catch { return null; }
}

export async function asegurarTabla(db: D1Database): Promise<void> {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS vigilancia_altas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      creado_en TEXT NOT NULL,
      token TEXT NOT NULL UNIQUE,
      nombre TEXT NOT NULL,
      cuit TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      marcas TEXT NOT NULL,
      estado TEXT NOT NULL DEFAULT 'pendiente',
      preapproval_id TEXT,
      suscripto_en TEXT
    )
  `).run();
  // Una suscripción de MP confirma una sola alta.
  await db.prepare(
    'CREATE UNIQUE INDEX IF NOT EXISTS vigilancia_altas_preapproval_uq ' +
    'ON vigilancia_altas(preapproval_id) WHERE preapproval_id IS NOT NULL'
  ).run();
}

export async function altaPorToken(db: D1Database, token: string): Promise<Alta | null> {
  return await db.prepare('SELECT * FROM vigilancia_altas WHERE token = ?').bind(token).first<Alta>();
}

export function marcasDe(alta: Pick<Alta, 'marcas'>): MarcaVigilada[] {
  try { return JSON.parse(alta.marcas) as MarcaVigilada[]; } catch { return []; }
}

async function enviar(apiKey: string, cuerpo: Record<string, unknown>): Promise<boolean> {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ from: FROM, ...cuerpo }),
    });
    if (!res.ok) console.error('vigilar Resend:', res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error('vigilar Resend fetch:', e);
    return false;
  }
}

function marco(etiqueta: string, titulo: string, cuerpo: string): string {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:24px 16px;background:#f1f5f9;font-family:Inter,-apple-system,'Segoe UI',sans-serif">
  <div style="max-width:600px;margin:0 auto;background:white;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">
    <div style="background:#0B1D3A;padding:28px 32px">
      <p style="margin:0 0 10px;color:rgba(255,255,255,.55);font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase">${esc(etiqueta)}</p>
      <h1 style="margin:0;color:white;font-size:21px">${esc(titulo)}</h1>
    </div>
    <div style="padding:20px 32px 32px;color:#0f172a;font-size:15px;line-height:1.6">${cuerpo}</div>
  </div>
</body></html>`;
}

function listaMarcas(marcas: MarcaVigilada[]): string {
  return `<ul style="margin:8px 0 16px;padding-left:20px">${marcas.map(m =>
    `<li><strong>${esc(m.nombre)}</strong>${m.dato ? ` <span style="color:#64748b">· acta(s): ${esc(m.dato)}</span>` : ''}</li>`
  ).join('')}</ul>`;
}

function fila(k: string, v: string): string {
  return `<tr><td style="padding:6px 12px 6px 0;color:#64748b;font-size:14px;width:34%;vertical-align:top">${esc(k)}</td>
    <td style="padding:6px 0;font-size:14px;font-weight:500">${esc(v) || '<span style="color:#94a3b8">sin dato</span>'}</td></tr>`;
}

/** Al estudio: entró un alta (todavía sin pago) o se confirmó la suscripción. */
export async function avisarEstudio(
  apiKey: string, alta: Omit<Alta, 'marcas'> & { marcas: MarcaVigilada[] }, pago: boolean,
): Promise<boolean> {
  const wa = alta.whatsapp.replace(/\D/g, '');
  const cuerpo = `
    <p style="margin:0 0 12px">${pago
      ? `<strong>Pagó.</strong> Mercado Pago confirma la suscripción <code>${esc(alta.preapproval_id ?? '')}</code>. Falta cargar estas marcas en el portal (ws 2).`
      : 'Completó el formulario y lo mandamos a pagar. <strong>Todavía sin pago confirmado</strong>: si paga y vuelve al sitio llega otro email; si no, cruzarlo contra el panel de Mercado Pago.'}</p>
    <table style="width:100%;border-collapse:collapse">
      ${fila('Nombre', alta.nombre)}${fila('CUIT', alta.cuit)}${fila('Email', alta.email)}${fila('WhatsApp', alta.whatsapp)}
    </table>
    <p style="margin:16px 0 0;font-weight:600">Marcas a vigilar</p>
    ${listaMarcas(alta.marcas)}
    ${wa ? `<p style="margin:0"><a href="https://wa.me/${esc(wa)}" style="color:#2563EB">Abrir WhatsApp</a></p>` : ''}`;
  return enviar(apiKey, {
    to: [ADMIN_EMAIL],
    reply_to: alta.email,
    subject: `Vigilancia ${pago ? 'PAGADA' : 'pendiente de pago'}: ${alta.nombre} (#${alta.id})`,
    html: marco(`UnaMarca · Vigilancia · alta #${alta.id}`, alta.nombre, cuerpo),
  });
}

/** Al cliente, sólo cuando Mercado Pago confirma la suscripción: un formulario
 *  público no manda emails a la dirección que alguien tipeó. */
export async function confirmarAlCliente(
  apiKey: string, alta: Pick<Alta, 'nombre' | 'email'> & { marcas: MarcaVigilada[] },
): Promise<boolean> {
  const cuerpo = `
    <p style="margin:0 0 12px">Hola ${esc(alta.nombre)}, ya quedó activa tu suscripción de vigilancia.</p>
    <p style="margin:0;font-weight:600">Marcas que vigilamos</p>
    ${listaMarcas(alta.marcas)}
    <p style="margin:0 0 12px">Todas las semanas revisamos las marcas nuevas que publica el INPI. Si aparece una parecida a las tuyas, te avisamos por WhatsApp para que puedas oponerte a tiempo.</p>
    <p style="margin:0 0 12px">Son ${pesos(VIGILAR_PRECIO)} por mes y se debitan solos por Mercado Pago. Podés cancelar cuando quieras desde tu cuenta de Mercado Pago, en Suscripciones.</p>
    <p style="margin:0 0 12px;color:#64748b;font-size:14px">La suscripción cubre la revisión semanal y los avisos. Presentar una oposición es un servicio aparte: sus honorarios y la tasa del INPI no están incluidos.</p>
    <p style="margin:0;color:#64748b;font-size:14px">Si querés cambiar o sumar una marca, respondé este email o escribinos por WhatsApp.</p>`;
  return enviar(apiKey, {
    to: [alta.email],
    reply_to: ADMIN_EMAIL,
    subject: 'Tu vigilancia de marcas ya está activa',
    html: marco('UnaMarca · Vigilancia de marcas', 'Tu vigilancia ya está activa', cuerpo),
  });
}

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
//
// Link precargado (`/vigilar?p=<token>`): el CRM de Vigilant (repo vigilant,
// botón «Link de vigilancia») postea los datos del lead a /api/vigilar/precarga
// y recibe un token corto. La clave no es un secreto nuevo: se deriva del que
// Vigilant y unamarca ya comparten, como el token de las promos (promos.ts):
//     Bearer = b64url(HMAC-SHA256(PEDIDOS_API_KEY, "unamarca-vigilar-v1"))
// Lo mismo calcula el CRM (clearance_agent/vigilar_link.py). La página lo lee con
// un GET y llena el formulario; el cliente puede corregir todo antes de enviar.
// Los datos viven en D1 (`vigilancia_precargas`) y no en la URL: el link no
// lleva email ni CUIT, y sin la clave nadie puede fabricar uno.
import type { D1Database } from '@/lib/server/checkout';
import {
  EMAIL_RE, pesos, VIGILAR_MAX_MARCAS, VIGILAR_PRECIO, type MarcaVigilada, type Precarga,
} from '@/lib/vigilar';

const FROM = 'UnaMarca <formulario@vigilante.unamarca.com.ar>';
const ADMIN_EMAIL = 'abogados@unamarca.com.ar';

export interface VigilarEnv {
  DB?: D1Database;
  RESEND_API_KEY?: string;
  MP_ACCESS_TOKEN?: string;
  /** Link del plan de suscripción (el `init_point` que da el panel de MP). */
  VIGILANCIA_PLAN_URL?: string;
  /** Secreto compartido con Vigilant; de él sale la clave de los links precargados. */
  PEDIDOS_API_KEY?: string;
}

/** Un link precargado deja de servir a los 60 días: después el formulario
 *  sale vacío, como sin link. */
export const PRECARGA_DIAS = 60;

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
  /** Token del link precargado del que vino el alta, si vino de uno. */
  precarga?: string | null;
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

/** 12 bytes al azar en base64url: 16 caracteres, como pide PRECARGA_RE. */
export function nuevoTokenPrecarga(): string {
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_');
}

function igualSeguro(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}

const ETIQUETA_CRM = 'unamarca-vigilar-v1';

/** La clave que manda el CRM, derivada del secreto compartido. */
export async function claveCrm(secreto: string | undefined): Promise<string | null> {
  // Un secreto corto es un secreto mal cargado: no abre nada.
  if (typeof secreto !== 'string' || secreto.length < 32) return null;
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey(
    'raw', enc.encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const firma = new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(ETIQUETA_CRM)));
  return btoa(String.fromCharCode(...firma)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Bearer del CRM. */
export async function autorizadoCrm(request: Request, env: VigilarEnv): Promise<boolean> {
  const clave = await claveCrm(env.PEDIDOS_API_KEY);
  if (!clave) return false;
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  return token.length > 0 && igualSeguro(token, clave);
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Lo mismo que acepta el formulario, con los mismos topes. Todo es opcional
 *  salvo al menos una marca: lo que falte lo completa el cliente. */
export function limpiarPrecarga(body: any): Precarga | null {
  const marcas: MarcaVigilada[] = (Array.isArray(body?.marcas) ? body.marcas : [])
    .slice(0, VIGILAR_MAX_MARCAS)
    .map((m: any) => ({ nombre: str(m?.nombre, 120), dato: str(m?.dato, 120) }))
    .filter((m: MarcaVigilada) => m.nombre);
  if (!marcas.length) return null;
  const email = str(body?.email, 200);
  return {
    nombre: str(body?.nombre, 200),
    cuit: str(body?.cuit, 20),
    email: EMAIL_RE.test(email) ? email : '',
    whatsapp: str(body?.whatsapp, 40),
    marcas,
  };
}

export async function precargaPorToken(
  db: D1Database, token: string,
): Promise<{ ref: string; datos: Precarga } | null> {
  const desde = new Date(Date.now() - PRECARGA_DIAS * 86_400_000).toISOString();
  const fila = await db.prepare(
    'SELECT ref, datos FROM vigilancia_precargas WHERE token = ? AND creado_en >= ?'
  ).bind(token, desde).first<{ ref: string; datos: string }>();
  if (!fila) return null;
  try { return { ref: fila.ref, datos: JSON.parse(fila.datos) as Precarga }; }
  catch { return null; }
}

/** El rótulo de la precarga para el email al estudio («lead 10324 · acta …»).
 *  Sin vencimiento: el alta ya se hizo y el aviso del pago puede llegar tarde. */
export async function refDePrecarga(db: D1Database, token: string | null | undefined): Promise<string> {
  if (!token) return '';
  try {
    const f = await db.prepare('SELECT ref FROM vigilancia_precargas WHERE token = ?')
      .bind(token).first<{ ref: string }>();
    return f?.ref || 'sin rótulo';
  } catch { return ''; }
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
  // Columna agregada después (link precargado). Si ya existe, el ALTER falla
  // y no pasa nada.
  try { await db.prepare('ALTER TABLE vigilancia_altas ADD COLUMN precarga TEXT').run(); }
  catch { /* ya estaba */ }
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS vigilancia_precargas (
      token TEXT PRIMARY KEY,
      creado_en TEXT NOT NULL,
      ref TEXT NOT NULL DEFAULT '',
      datos TEXT NOT NULL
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
  origen = '',
): Promise<boolean> {
  const wa = alta.whatsapp.replace(/\D/g, '');
  const cuerpo = `
    <p style="margin:0 0 12px">${pago
      ? `<strong>Pagó.</strong> Mercado Pago confirma la suscripción <code>${esc(alta.preapproval_id ?? '')}</code>. Falta cargar estas marcas en el portal (ws 2).`
      : 'Completó el formulario y lo mandamos a pagar. <strong>Todavía sin pago confirmado</strong>: si paga y vuelve al sitio llega otro email; si no, cruzarlo contra el panel de Mercado Pago.'}</p>
    ${origen ? `<p style="margin:0 0 12px;color:#64748b;font-size:14px">Vino del link precargado del CRM: ${esc(origen)}.</p>` : ''}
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

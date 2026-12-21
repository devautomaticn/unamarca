// POST /api/vigilar: alta de la vigilancia de marcas paga (página /vigilar).
//
// Guarda el alta en D1 (`vigilancia_altas`, estado `pendiente`), le avisa al
// estudio y devuelve el link del plan de Mercado Pago para que la página mande
// al cliente a suscribirse. El pago se confirma después, en
// /api/vigilar/confirmar. Ver src/lib/server/vigilar.ts.
import type { APIRoute } from 'astro';
import { runtime } from '@/lib/server/runtime';
import { json } from '@/lib/server/checkout';
import {
  asegurarTabla, avisarEstudio, linkDePago, nuevoToken, refDePrecarga, type VigilarEnv,
} from '@/lib/server/vigilar';
import { EMAIL_RE, PRECARGA_RE, VIGILAR_MAX_MARCAS, type MarcaVigilada } from '@/lib/vigilar';

export const prerender = false;

const MAX_BYTES = 8_000;
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export const POST: APIRoute = async (context) => {
  const { env, waitUntil } = runtime<VigilarEnv>(context.locals);

  const raw = await context.request.text();
  if (raw.length > MAX_BYTES) return json({ success: false, error: 'Formulario demasiado largo' }, 413);
  let body: any;
  try { body = JSON.parse(raw); } catch { return json({ success: false, error: 'Cuerpo inválido' }, 400); }

  // Honeypot: un bot que completa el campo oculto recibe "ok" y no se guarda nada.
  if (str(body?.website, 200)) return json({ success: true, pago: null });

  const nombre = str(body?.nombre, 200);
  const cuit = str(body?.cuit, 20);
  const email = str(body?.email, 200);
  const whatsapp = str(body?.whatsapp, 40);
  // El token del link precargado, si vino de uno: sólo para saber de dónde
  // salió el alta. Los datos que valen son los que mandó el formulario.
  const pTok = str(body?.precarga, 20);
  const precarga = PRECARGA_RE.test(pTok) ? pTok : null;
  const marcas: MarcaVigilada[] = (Array.isArray(body?.marcas) ? body.marcas : [])
    .slice(0, VIGILAR_MAX_MARCAS)
    .map((m: any) => ({ nombre: str(m?.nombre, 120), dato: str(m?.dato, 120) }))
    .filter((m: MarcaVigilada) => m.nombre);

  if (!nombre || !EMAIL_RE.test(email) || whatsapp.replace(/\D/g, '').length < 8 || !marcas.length) {
    return json({ success: false, error: 'Faltan datos' }, 400);
  }
  if (!env.DB) return json({ success: false, error: 'No configurado' }, 500);

  const token = nuevoToken();
  let id: number;
  try {
    await asegurarTabla(env.DB);
    const r = await env.DB.prepare(
      'INSERT INTO vigilancia_altas (creado_en, token, nombre, cuit, email, whatsapp, marcas, precarga) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(new Date().toISOString(), token, nombre, cuit, email, whatsapp, JSON.stringify(marcas), precarga).run();
    id = (r.meta?.last_row_id as number) ?? 0;
  } catch (e) {
    console.error('vigilar D1:', e);
    return json({ success: false, error: 'No se pudo guardar' }, 500);
  }

  if (env.RESEND_API_KEY) {
    const origen = await refDePrecarga(env.DB, precarga);
    waitUntil(avisarEstudio(env.RESEND_API_KEY, {
      id, token, nombre, cuit, email, whatsapp, marcas, estado: 'pendiente', preapproval_id: null, precarga,
    }, false, origen));
  }

  return json({ success: true, token, pago: linkDePago(env.VIGILANCIA_PLAN_URL) });
};

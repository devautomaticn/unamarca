// POST /api/vigilar/confirmar: une el pago con el alta.
//
// Mercado Pago devuelve al cliente a /vigilar con `?preapproval_id=…`; la
// página manda ese id junto con el token del alta que guardó antes de irse a
// pagar. Acá no se le cree al navegador: se le pregunta a MP si esa suscripción
// está autorizada y si es del plan de vigilancia. Recién entonces el alta pasa
// a `suscripto` y sale la confirmación al cliente.
import type { APIRoute } from 'astro';
import { runtime } from '@/lib/server/runtime';
import { json } from '@/lib/server/checkout';
import {
  altaPorToken, asegurarTabla, avisarEstudio, confirmarAlCliente, marcasDe, planId,
  refDePrecarga, type VigilarEnv,
} from '@/lib/server/vigilar';
import { TOKEN_RE } from '@/lib/vigilar';

export const prerender = false;

const PREAPPROVAL_RE = /^[A-Za-z0-9_-]{8,64}$/;

export const POST: APIRoute = async (context) => {
  const { env, waitUntil } = runtime<VigilarEnv>(context.locals);

  let body: any;
  try { body = await context.request.json(); } catch { return json({ success: false }, 400); }
  const token = typeof body?.token === 'string' ? body.token : '';
  const preapproval = typeof body?.preapproval_id === 'string' ? body.preapproval_id : '';
  if (!TOKEN_RE.test(token) || !PREAPPROVAL_RE.test(preapproval)) return json({ success: false }, 400);
  if (!env.DB || !env.MP_ACCESS_TOKEN) return json({ success: false, error: 'No configurado' }, 500);

  try {
    await asegurarTabla(env.DB);
    const alta = await altaPorToken(env.DB, token);
    if (!alta) return json({ success: false }, 404);
    const marcas = marcasDe(alta);
    const resumen = { nombre: alta.nombre, marcas };
    if (alta.estado === 'suscripto') return json({ success: true, estado: 'suscripto', ...resumen });

    const res = await fetch(`https://api.mercadopago.com/preapproval/${preapproval}`, {
      headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}` },
    });
    if (!res.ok) {
      console.error('vigilar MP preapproval:', res.status, await res.text());
      return json({ success: true, estado: 'pendiente', ...resumen });
    }
    const mp: any = await res.json();
    const plan = planId(env.VIGILANCIA_PLAN_URL);
    // Sin plan configurado no se confirma nada: cualquier suscripción ajena de
    // la cuenta serviría para activar un alta.
    if (!plan || mp?.preapproval_plan_id !== plan || mp?.status !== 'authorized') {
      return json({ success: true, estado: 'pendiente', ...resumen });
    }

    // Compare-and-set: sólo confirma el alta que sigue pendiente. El índice
    // único corta el intento de usar la misma suscripción para otra alta.
    let cambio = 0;
    try {
      const r = await env.DB.prepare(
        "UPDATE vigilancia_altas SET estado = 'suscripto', preapproval_id = ?, suscripto_en = ? " +
        "WHERE id = ? AND estado = 'pendiente'"
      ).bind(preapproval, new Date().toISOString(), alta.id).run();
      cambio = (r.meta?.changes as number) ?? 0;
    } catch (e) {
      console.error('vigilar confirmar (suscripción ya usada):', e);
      return json({ success: true, estado: 'pendiente', ...resumen });
    }

    if (cambio && env.RESEND_API_KEY) {
      const key = env.RESEND_API_KEY;
      const origen = await refDePrecarga(env.DB, alta.precarga);
      waitUntil(avisarEstudio(key, { ...alta, marcas, estado: 'suscripto', preapproval_id: preapproval }, true, origen));
      waitUntil(confirmarAlCliente(key, { nombre: alta.nombre, email: alta.email, marcas }));
    }
    return json({ success: true, estado: 'suscripto', ...resumen });
  } catch (e) {
    console.error('vigilar confirmar:', e);
    return json({ success: false }, 500);
  }
};

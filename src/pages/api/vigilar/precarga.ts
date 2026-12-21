// /api/vigilar/precarga: el link precargado de /vigilar.
//
//   POST (Bearer derivado de PEDIDOS_API_KEY, ver vigilar.ts): lo llama el CRM de Vigilant con los datos
//        del lead. Guarda una fila en `vigilancia_precargas` y devuelve el
//        token y el link (`https://unamarca.com.ar/vigilar/?p=<token>`).
//   GET ?p=<token> (público): lo llama la página para llenar el formulario.
//        Devuelve sólo los campos del formulario. Un token que no existe o
//        venció da 404 y la página sale vacía, como sin link.
//
// El token son 96 bits al azar: no se adivina. Lo que devuelve el GET es lo
// mismo que el cliente ve escrito en el formulario. Ver src/lib/server/vigilar.ts.
import type { APIRoute } from 'astro';
import { runtime } from '@/lib/server/runtime';
import {
  asegurarTabla, autorizadoCrm, limpiarPrecarga, nuevoTokenPrecarga, precargaPorToken,
  type VigilarEnv,
} from '@/lib/server/vigilar';
import { PRECARGA_RE } from '@/lib/vigilar';

export const prerender = false;

const MAX_BYTES = 8_000;
const SITE = 'https://unamarca.com.ar';

// Nada de esto se cachea: lleva datos de una persona.
function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export const POST: APIRoute = async (context) => {
  const { env } = runtime<VigilarEnv>(context.locals);
  // Sin clave, la ruta no existe: el mismo 404 que una URL cualquiera.
  if (!(await autorizadoCrm(context.request, env))) return new Response('Not Found', { status: 404 });
  if (!env.DB) return json({ success: false, error: 'No configurado' }, 500);

  const raw = await context.request.text();
  if (raw.length > MAX_BYTES) return json({ success: false, error: 'Demasiado largo' }, 413);
  let body: any;
  try { body = JSON.parse(raw); } catch { return json({ success: false, error: 'Cuerpo inválido' }, 400); }

  const datos = limpiarPrecarga(body);
  if (!datos) return json({ success: false, error: 'Falta al menos una marca' }, 400);
  const ref = typeof body?.ref === 'string' ? body.ref.trim().slice(0, 120) : '';

  const token = nuevoTokenPrecarga();
  try {
    await asegurarTabla(env.DB);
    await env.DB.prepare(
      'INSERT INTO vigilancia_precargas (token, creado_en, ref, datos) VALUES (?, ?, ?, ?)'
    ).bind(token, new Date().toISOString(), ref, JSON.stringify(datos)).run();
  } catch (e) {
    console.error('vigilar precarga D1:', e);
    return json({ success: false, error: 'No se pudo guardar' }, 500);
  }
  return json({ success: true, token, url: `${SITE}/vigilar/?p=${token}` });
};

export const GET: APIRoute = async (context) => {
  const { env } = runtime<VigilarEnv>(context.locals);
  const p = context.url.searchParams.get('p') ?? '';
  if (!PRECARGA_RE.test(p)) return json({ success: false }, 400);
  if (!env.DB) return json({ success: false }, 500);
  try {
    await asegurarTabla(env.DB);
    const fila = await precargaPorToken(env.DB, p);
    if (!fila) return json({ success: false }, 404);
    // Sólo los campos del formulario: el rótulo del lead es interno.
    return json({ success: true, datos: fila.datos });
  } catch (e) {
    console.error('vigilar precarga GET:', e);
    return json({ success: false }, 500);
  }
};

// POST /api/checkout/order/:ref/progreso
// Guarda lo que el cliente lleva cargado de la fase B (post-pago) mientras la
// completa: descripciones, colores, y los datos del titular.
//
// Por qué existe: hasta que se firma, todo eso vivía SOLO en el localStorage del
// navegador. Un cliente que pagaba y cerraba la pestaña —o que volvía desde otro
// dispositivo— dejaba el pedido cobrado y sin datos, y había que perseguirlo por
// WhatsApp. Con esto, entrar de nuevo a /registrar?order=<ref> devuelve lo que
// había cargado, desde cualquier lado.
//
// NO es `completion`: eso es la versión final, firmada, y la escribe el PATCH.
// Este endpoint nunca la toca. El ref es la llave de acceso, igual que en el
// resto de las rutas del pedido.
import type { APIRoute } from 'astro';
import { runtime } from '@/lib/server/runtime';

// Ruta de servidor: se ejecuta por request, no se prerenderiza.
export const prerender = false;

import { type CheckoutEnv, ensureProgresoColumn, ensureSchema, json } from '@/lib/server/checkout';
import { MAX_TITULARES } from '@/lib/checkout/constants';
import { variantePoder } from '@/lib/checkout/cartaPoder';

/** Tope del cuerpo. El progreso son campos de texto: sin firma (que es una data
 *  URL grande) y sin PDF, no hay forma de que se acerque a esto por las buenas. */
const MAX_BYTES = 100_000;

export const POST: APIRoute = async ({ params, request, locals }) => {
  const { env } = runtime<CheckoutEnv>(locals);
  if (!env.DB) return json({ error: 'Base de datos no configurada' }, 500);
  await ensureSchema(env.DB);
  await ensureProgresoColumn(env.DB);

  const ref = String(params.ref || '');
  const row = await env.DB.prepare('SELECT ref, completion, progreso FROM orders WHERE ref = ?')
    .bind(ref).first<{ ref: string; completion: string | null; progreso: string | null }>();
  if (!row) return json({ error: 'Pedido no encontrado' }, 404);
  // Ya firmado: lo que valga es `completion`. Un guardado tardío (una pestaña
  // vieja que quedó abierta) no puede pisar lo que ya se envió.
  if (row.completion !== null) return json({ ok: true, ignorado: 'pedido ya enviado' });

  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Cuerpo inválido' }, 400);
  }

  // La variante del poder no se pierde con un guardado que no la trae: una
  // pestaña abierta antes de mandarle el link nuevo sigue guardando sin ella.
  let previo: any = null;
  try { previo = row.progreso ? JSON.parse(row.progreso) : null; } catch { /* ignorar */ }

  // Solo se guarda la forma que conocemos: nada de aceptar un blob arbitrario
  // que después haya que interpretar del otro lado.
  // Los titulares van también: sin ellos, el que retomaba desde otro
  // dispositivo recuperaba la marca pero no a los dueños (con cinco titulares,
  // cinco sets de datos para volver a tipear).
  const progreso = {
    values: body?.values && typeof body.values === 'object' ? body.values : {},
    titulares: Array.isArray(body?.titulares)
      ? body.titulares.filter((t: unknown) => t && typeof t === 'object').slice(0, MAX_TITULARES)
      : [],
    marcas: Array.isArray(body?.marcas) ? body.marcas : [],
    poder: variantePoder(body?.poder) ?? variantePoder(previo?.poder),
    at: new Date().toISOString(),
  };

  const raw = JSON.stringify(progreso);
  if (raw.length > MAX_BYTES) return json({ error: 'Progreso demasiado grande' }, 413);

  await env.DB.prepare('UPDATE orders SET progreso = ?, updated_at = ? WHERE ref = ?')
    .bind(raw, progreso.at, ref).run();

  return json({ ok: true, at: progreso.at });
};

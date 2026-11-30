// Alta del pedido en el portal Vigilante: arma el payload desde D1, lo manda,
// guarda el resultado y avisa al estudio de lo que el portal no ve.
//
// ⚠️ CUÁNDO CORRE. Con un solo titular, apenas se completa el checkout (es el
// comportamiento de siempre). Con cotitulares, recién CUANDO FIRMAN TODOS: hasta
// ese momento los datos de cada cotitular no existen —los carga él mismo al
// firmar— y dar de alta un contacto sin nombre, sin CUIT y sin domicilio deja
// basura en el portal que después hay que limpiar a mano. Nada se presenta
// antes del poder completo, así que no se pierde nada esperando.
//
// Vive acá y no en la ruta porque lo disparan dos caminos: el PATCH del pedido
// y la última firma de la cadena (`/api/firma/<token>`). El
// `Idempotency-Key: alta-<ref>` hace que un doble disparo devuelva los ids del
// primer intento en vez de duplicar.

import {
  type CheckoutEnv, type DocPrioridad, consolidarMarcas, ensureVigilanteColumn, pdfDesdeBase64,
  poderKeyFor, prioridadKeyFor, titularesDesdeCompletion,
} from './checkout';
import { nombreArchivoPoder, variantePoder } from '@/lib/checkout/cartaPoder';
import {
  crearAltaVigilante, subirPrioridadesDiferidas, type AltaResultado, type VigilanteEnv,
} from './vigilante';
import { sendVigilanteAlert } from './notify';
import { apellidoArchivo, esDelExterior, formatPorcentaje, tipoMarcaLabel } from '@/lib/checkout/constants';

interface AltaEnv extends CheckoutEnv, VigilanteEnv {
  RESEND_API_KEY?: string;
}

/** Da de alta el pedido. Nunca lanza: el pedido ya está pago y guardado, así
 *  que un problema del portal no puede voltear nada de lo que ya pasó. */
export async function darDeAltaEnVigilante(
  env: AltaEnv,
  opts: {
    ref: string;
    /** Sólo en producción se avisa la falta de credencial: en los previews y en
     *  local es lo normal y sería un email por cada pedido de prueba. */
    esProduccion: boolean;
  },
): Promise<AltaResultado> {
  const { ref, esProduccion } = opts;

  const row = await env.DB.prepare(
    'SELECT payload, completion FROM orders WHERE ref = ?'
  ).bind(ref).first<{ payload: string; completion: string | null }>();
  if (!row) {
    return { ok: false, omitido: true, error: `El pedido ${ref} no existe` };
  }

  // Se relee de D1 en vez de recibirlo por parámetro: para cuando dispara la
  // última firma, el `completion` ya tiene los datos que cargó cada cotitular,
  // y las correcciones de tipo post-pago ya quedaron persistidas en `payload`.
  const stored = JSON.parse(row.payload);
  const completion = row.completion ? JSON.parse(row.completion) : {};
  const { storedMarcas, marcas } = consolidarMarcas(stored, completion);
  const titulares = titularesDesdeCompletion(completion);

  const contactoEmail = stored.contacto?.email || completion?.contacto?.email || '';
  const whatsapp = stored.contacto?.whatsapp || completion?.contacto?.whatsapp || '';

  // Los logos salen de R2. Si el binding no está o el objeto no aparece, el
  // alta sigue sin la imagen: el estudio la tiene igual en el email.
  const logosBytes: (ArrayBuffer | null)[] = storedMarcas.map(() => null);
  for (let i = 0; i < marcas.length; i++) {
    const key = storedMarcas[i]?.logoKey;
    if (!key || !env.LOGOS) continue;
    try {
      const obj = await env.LOGOS.get(key);
      if (obj) logosBytes[i] = await obj.arrayBuffer();
    } catch (e) {
      console.error(`[vigilante] no se pudo leer el logo ${key}:`, e);
    }
  }

  // La carta poder firmada. En R2 sólo está la COMPLETA (con cotitulares la
  // archiva la última firma), que es la única que se puede adjuntar: un poder a
  // medio firmar subido al portal parecería el definitivo.
  //
  // El fallback a `completion` es para el pedido de un solo titular cuando el
  // bucket no está habilitado: ahí el PDF ya viaja en el payload del PATCH y
  // quedó guardado en D1. Sin R2 el checkout igual funciona (el logo se pide
  // por WhatsApp), y el poder no tiene por qué perderse por eso.
  let poderBytes: ArrayBuffer | null = null;
  if (env.LOGOS) {
    try {
      const obj = await env.LOGOS.get(poderKeyFor(ref));
      if (obj) poderBytes = await obj.arrayBuffer();
    } catch (e) {
      console.error(`[vigilante] no se pudo leer la carta poder de ${ref}:`, e);
    }
  }
  if (!poderBytes && titulares.length === 1) {
    poderBytes = pdfDesdeBase64(completion?.cartaPdfBase64);
  }
  if (!poderBytes) {
    // El portal lo va a reportar como `poder_faltante` y el aviso al estudio
    // sale por ahí. Esto es para poder ubicarlo en el log del pedido.
    console.warn(`[vigilante] ${ref}: el alta va sin carta poder adjunta`);
  }
  const principal = titulares.find(t => t.firmaAqui) ?? titulares[0];

  // Los PDF de cada solicitud de origen, de R2. Que no estén es lo normal
  // (casi nadie reivindica prioridad, y quien lo hace a veces todavía no tiene
  // el certificado): el estudio lo sube después a mano en el portal, que marca
  // en rojo el trámite hasta que lo tenga.
  const leerPrioridad = async (i: number, id: string, doc: DocPrioridad) => {
    if (!env.LOGOS) return null;
    try {
      const obj = await env.LOGOS.get(prioridadKeyFor(ref, i, id, doc));
      return obj
        ? { filename: `${doc}-prioridad-${ref}-marca-${i + 1}-${id}.pdf`, bytes: await obj.arrayBuffer() }
        : null;
    } catch (e) {
      console.error(`[vigilante] no se pudo leer el ${doc} de prioridad ${id} de ${ref} (marca ${i + 1}):`, e);
      return null;
    }
  };
  const prioridadesAlta = await Promise.all(marcas.map((m, i) => Promise.all(
    m.prioridades.map(async p => ({
      ...p,
      certificado: await leerPrioridad(i, p.id, 'certificado'),
      traduccion: await leerPrioridad(i, p.id, 'traduccion'),
    })),
  )));

  const alta = await crearAltaVigilante(env, {
    ref,
    poder: poderBytes
      ? {
        // El mismo nombre con el que se archiva por email: Apellido_Marca_Fecha.
        filename: nombreArchivoPoder({
          apellido: apellidoArchivo(principal),
          marca: marcas[0]?.nombre,
          fecha: completion?.fechaPoder ?? null,
          ref,
        }),
        bytes: poderBytes,
      }
      : null,
    // Un contacto por titular. El portal deduplica por CUIT, así que un
    // cotitular que ya existe se reusa en vez de duplicarse.
    contactos: titulares.map((x, i) => {
      const d = x.domicilio;
      const juridica = x.tipoPersona === 'Juridica';
      // Del exterior: sin CUIT ni provincia (el saneador ya los vació), y el país
      // por nombre. La identificación tributaria de su país no tiene campo en el
      // portal y NO va en `cuit` —es lo que deduplica—: queda en las notas.
      const exterior = esDelExterior(d.pais);
      const rep = x.representante;
      return {
        // En una jurídica `nombre` es la razón social y no hay apellido.
        nombre: x.nombre,
        apellido: juridica ? '' : x.apellido,
        tipo: juridica ? 'Juridica' as const : 'Humana' as const,
        cuit: x.cuit,
        // El teléfono del pedido es de quien lo completó: no se le cuelga a un
        // cotitular un WhatsApp que no es suyo.
        email: x.email || (x.firmaAqui ? contactoEmail : ''),
        telefono: x.firmaAqui ? whatsapp : '',
        // Los campos de persona humana NO se mandan en una jurídica. El portal
        // los descarta y avisa con `campos_del_otro_tipo`, pero antes de eso los
        // guardaba: quedaban invisibles en la ficha (el formulario esconde esas
        // filas para una sociedad) y salían en cada consulta que la leyera.
        tipo_doc: juridica ? '' : (x.documento?.tipo || ''),
        documento: juridica ? '' : (x.documento?.numero || ''),
        genero: juridica ? '' : x.genero,
        estado_civil: juridica ? '' : x.estadoCivil,
        conyuge: juridica ? '' : (x.nombreConyuge || ''),
        // La inscripción registral sí es del contacto: estable, y la misma en
        // cada trámite. Quién firma por la sociedad NO va — es del acto, vive
        // en la carta poder, y el portal no tiene dónde guardarlo a propósito.
        inscripcion_registro: juridica ? (x.inscripcion?.registro || '') : '',
        inscripcion_numero: juridica ? (x.inscripcion?.numero || '') : '',
        inscripcion_fecha: juridica ? (x.inscripcion?.fecha || '') : '',
        pais: d.pais || 'Argentina',
        provincia: d.provincia,
        calle: d.calle,
        numero: d.numero,
        piso: d.piso || '',
        depto: d.depto || '',
        localidad: d.localidad,
        cp: d.codigoPostal,
        notas: `Alta automática desde el checkout web. Pedido ${ref}.`
          + (titulares.length > 1
            ? ` Cotitular ${i + 1} de ${titulares.length} (${formatPorcentaje(x.porcentaje)}%).`
            : '')
          // Es lo que se mira antes de reusar el poder en otro trámite.
          + (variantePoder(completion?.poder) === 'acotado'
            ? ' Poder acotado a las marcas y clases de este pedido, sin transferencias.'
            : '')
          // El portal no tiene campo para el firmante y no lo va a tener (ver
          // arriba). Queda en las notas para que quien mire la ficha sepa quién
          // firmó ESTE poder sin tener que abrir el PDF.
          + (exterior && x.idTributaria
            ? ` Identificación tributaria (${d.pais}): ${x.idTributaria}.`
            : '')
          + (juridica && rep?.nombre
            ? ` Carta poder firmada por ${rep.nombre}`
              + (rep.documento ? ` (${rep.tipoDoc || 'DNI'} ${rep.documento})` : '')
              + (rep.caracter ? `, ${rep.caracter}` : '')
              + '.'
            : ''),
      };
    }),
    titulares: titulares.map((x, i) => ({ contacto: i, porcentaje: x.porcentaje })),
    marcas: marcas.map((m, i) => ({
      // En una figurativa el nombre es nuestra referencia interna, no una
      // denominación ante el INPI: el `tipo` que va al lado ya lo aclara.
      denominacion: m.nombre,
      tipo: tipoMarcaLabel(m.tipo ?? 'denominativa'),
      clases: m.clases,
      descripcion: m.descripcion,
      colores: m.colores,
      alto: m.alto ?? null,
      ancho: m.ancho ?? null,
      logo: logosBytes[i]
        ? { filename: `logo-${ref}-marca-${i + 1}.jpg`, bytes: logosBytes[i]! }
        : null,
      prioridades: prioridadesAlta[i],
    })),
  });

  // Los certificados que no entraron en el tope de 8 MB del alta se suben
  // ahora, trámite por trámite. Lo que no se pueda subir queda como
  // advertencia y sale en el email al estudio, igual que antes.
  if (alta.diferidos?.length) {
    const fallas = await subirPrioridadesDiferidas(env, alta);
    console.log(`[vigilante] ${ref}: ${alta.diferidos.length} PDF de prioridad no entraron en el alta`
      + (fallas.length ? `; ${fallas.length} quedaron sin subir (van en el aviso)` : '; subidos aparte'));
    // El portal avisa `certificado_faltante` en el 201 porque, al momento del
    // alta, el certificado diferido todavía no estaba. Si después se subió y
    // ninguna otra prioridad de esa marca quedó sin certificado, el aviso ya
    // no es cierto: dejarlo mandaría al estudio una alerta falsa.
    const conFalla = new Set(fallas.map(f => f.marca));
    const completas = new Set(marcas
      .filter((m, i) => m.prioridades.length && !conFalla.has(m.nombre)
        && prioridadesAlta[i].every(p => p.certificado))
      .map(m => m.nombre));
    alta.advertencias = [
      ...(alta.advertencias ?? []).filter(a =>
        !(a.codigo === 'certificado_faltante' && a.marca && completas.has(a.marca))),
      ...fallas,
    ];
  }
  // Son bytes: no van a D1 ni vuelven a nadie.
  delete alta.diferidos;

  if (alta.omitido) {
    console.warn(`[vigilante] alta omitida para ${ref}: ${alta.error}`);
  } else if (!alta.ok) {
    console.error(`[vigilante] alta fallida para ${ref}:`, alta.status, alta.error, alta.detalles);
  } else {
    // Un 201 no significa que los datos estén bien: las advertencias son el
    // único aviso de que el mapeo se rompió, porque no falla ningún pedido.
    if (alta.advertencias?.length) {
      console.warn(`[vigilante] advertencias en ${ref}:`, JSON.stringify(alta.advertencias));
    }
    console.log(`[vigilante] alta ok para ${ref}: trámites ${alta.tramites?.join(', ')}`);
  }

  try {
    // La columna se agregó después de la tabla original: puede no existir en una
    // base recién creada.
    await ensureVigilanteColumn(env.DB);
    await env.DB.prepare('UPDATE orders SET vigilante = ? WHERE ref = ?')
      .bind(JSON.stringify({ ...alta, at: new Date().toISOString() }), ref).run();
  } catch (e) {
    console.error('No se pudo guardar el resultado del alta en Vigilante:', e);
  }

  // El portal avisa por email al estudio cuando devuelve 400, 403 o 500. Lo que
  // NO ve nadie del otro lado son las advertencias de un 201 (el mapeo se
  // rompió pero el pedido entró igual) y un timeout de red (la request nunca
  // llegó). Eso lo avisamos nosotros.
  const necesitaAtencion = (alta.omitido && esProduccion)
    || (!alta.ok && !alta.omitido && !alta.status)
    || !!alta.advertencias?.length;
  if (necesitaAtencion && env.RESEND_API_KEY) {
    try {
      await sendVigilanteAlert(env.RESEND_API_KEY, { ref, alta });
    } catch (e) {
      console.error('No se pudo avisar del alta en Vigilante:', e);
    }
  }

  return alta;
}

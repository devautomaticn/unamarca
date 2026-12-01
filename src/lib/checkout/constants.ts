// Config del self-checkout — precios, apoderado y contacto.
// Un solo lugar para actualizar valores (inflación, cambios de domicilio).
//
// Subir un precio acá NO toca los pedidos ya creados: el importe de la
// preferencia de Mercado Pago queda fijado al crearla, y el desglose viaja
// congelado en `payload.pricing` (ver `pricingDesdeSnapshot()` más abajo). Lo
// que sí cambia al instante es lo que ve un lead con un link viejo de
// `/registrar`: la página es estática y se rebuildea con el precio nuevo.

import { ARANCEL_MARCA_NUEVA, ARANCEL_VIGENCIA } from '../../data/arancel-vigente';

/** Lo que paga el cliente por clase, arancel del INPI incluido. ES EL PRECIO:
 *  los anuncios de Meta prometen este total (ver `ads_descuento_119` y
 *  `ads_cupos_10` en `wa.ts`). Para cambiarlo hay que cambiar también los
 *  anuncios y `venta_total` en la config del CRM de Sofía (repo vigilant). */
export const TOTAL_POR_CLASE = 119_569;

export const PRICING = {
  /** Honorarios del registro, POR CLASE: el total menos el arancel del INPI.
   *
   *  NO se escriben a mano. El arancel sube todos los meses con la UMAPI y el
   *  aumento sale de acá, así el total no se mueve cuando entra el commit de
   *  `aranceles-inpi`. Se redondea a centavos sólo para limpiar la resta. */
  honorarios: Math.round((TOTAL_POR_CLASE - ARANCEL_MARCA_NUEVA) * 100) / 100,
  /** Upsell: Garantía de Devolución, POR CLASE (si el INPI deniega una clase,
   *  se devuelven los honorarios de esa clase) */
  garantia: 20_000,
  /** Arancel INPI: solicitud de registro, POR CLASE (100 UMAPIS).
   *
   *  NO se escribe a mano. El INPI ajusta la UMAPI todos los meses por IPC, y
   *  este valor lo baja del portal `scripts/actualizar-aranceles.mjs` todos los
   *  días desde GitHub Actions. Tocarlo acá lo pisa la próxima corrida. */
  arancelInpi: ARANCEL_MARCA_NUEVA,
  /** Mes de referencia del valor UMAPI mostrado (también automático) */
  arancelVigencia: ARANCEL_VIGENCIA,
  /** Precio tachado del "Precio especial" de la home. Es un ancla comercial,
   *  no un importe calculado: no sale de `honorarios + arancelInpi` ni se
   *  cobró nunca. Vive acá para que no vuelva a quedar escrito a mano en
   *  `index.astro` y desincronizado del precio real (pasó entre abril y
   *  agosto 2026: la home cotizaba $145.000 y el checkout cobraba $109.735). */
  precioLista: 210_000,
  /** Precio de lista de la vigilancia anual (se muestra tachado → gratis).
   *  TODO: igualar al precio real standalone de vigilante.unamarca.com.ar */
  vigilanciaLista: 30_000,
  /** Guía DIY (`/guia/<token>`). Precio único, no por clase ni por marca: es
   *  el mismo trámite explicado, sin importar cuántas marcas registre después.
   *  Se vende SOLO por WhatsApp, a leads que rebotaron por precio. */
  guia: 25_000,
  /** Términos y condiciones + política de privacidad de una app o web, a
   *  medida (`/terminos-y-condiciones-app`). Precio único por los dos
   *  documentos: es lo que pagó el primer cliente (CLIPI, 2026-11-04). Se
   *  vende por WhatsApp; el relevamiento es `/formulario-terminos`. */
  terminos: 80_000,
  /** Contrato de locación de servicios a medida
   *  (`/contrato-de-locacion-de-servicios`). Mismo precio y misma venta por
   *  WhatsApp que los términos (Mike, 2026-11-06). */
  locacionServicios: 80_000,
  /** Acuerdo de confidencialidad (NDA) a medida (`/acuerdo-de-confidencialidad`).
   *  Mismo precio y misma venta por WhatsApp que los términos (Mike, 2026-11-06). */
  confidencialidad: 80_000,
} as const;

/** Máximo de clases POR MARCA; más que esto se deriva a WhatsApp */
export const MAX_CLASES = 5;

/** Máximo de marcas por pedido online; más que esto se deriva a WhatsApp */
export const MAX_MARCAS = 3;

/** Máximo de cotitulares de una marca. El INPI no pone tope, nosotros sí: con
 *  más que esto el paso 6 se vuelve interminable y la cadena de firmas, un
 *  seguimiento a mano. Más titulares se derivan a WhatsApp.
 *
 *  Era 3 hasta 2026-10-14. Sube a 10 porque de cada cotitular el paso 6 pide
 *  sólo email y porcentaje (el resto lo carga cada uno al firmar), así que diez
 *  tarjetas siguen siendo cortas. Diez es también el techo de contactos por
 *  pedido de la API de altas del portal (`limite_items` de la credencial del
 *  formulario, default 10): cada titular viaja como un contacto, una sola vez
 *  aunque haya varias marcas. Subir esto por encima de 10 exige subir primero
 *  ese límite, o el alta se rechaza ENTERA después de cobrar. */
export const MAX_TITULARES = 10;

/** Techo duro de líneas del pedido (una línea = una marca en una clase) */
export const MAX_LINEAS = MAX_MARCAS * MAX_CLASES;

/** Los tres tipos de marca que acepta el INPI en Marcas/Nuevas.
 *  · denominativa: solo el nombre, sin imagen. Es el caso por defecto.
 *  · mixta: nombre + logo. La denominación debe transcribir TODO el texto de
 *    la imagen, o la Dirección corrige la solicitud.
 *  · figurativa: solo el logo, SIN texto. No tiene denominación ante el INPI:
 *    el `nombre` que guardamos es una referencia interna nuestra. */
export type TipoMarca = 'denominativa' | 'mixta' | 'figurativa';

export const TIPOS_MARCA: { value: TipoMarca; label: string; ayuda: string }[] = [
  {
    value: 'denominativa',
    label: 'Denominativa',
    ayuda: 'Registramos el nombre de tu marca, sin logo. Es la protección más amplia.',
  },
  {
    value: 'mixta',
    label: 'Mixta',
    ayuda: 'Nombre y logo juntos. Después del pago te pedimos la imagen.',
  },
  {
    value: 'figurativa',
    label: 'Figurativa',
    ayuda: 'Solo el logo, sin texto. Después del pago te pedimos la imagen.',
  },
];

/** Normaliza cualquier forma histórica del tipo ('Denominativa', 'MIXTA', …).
 *  Todo lo que no se reconozca cae en denominativa, que es lo que se vendió
 *  hasta que existieron los otros dos tipos. */
export function normalizeTipoMarca(raw: unknown): TipoMarca {
  const v = String(raw ?? '').trim().toLowerCase();
  return v === 'mixta' || v === 'figurativa' ? v : 'denominativa';
}

/** 'denominativa' → 'Denominativa' (para mostrar y para el payload legado v1) */
export function tipoMarcaLabel(t: TipoMarca): string {
  return TIPOS_MARCA.find(x => x.value === t)!.label;
}

/** Mixta y figurativa se presentan con imagen; denominativa no. */
export function requiereLogo(t: TipoMarca): boolean {
  return t !== 'denominativa';
}

/** La figurativa no lleva denominación ante el INPI: el nombre que guardamos
 *  es solo una referencia interna para identificar el pedido. */
export function tieneDenominacion(t: TipoMarca): boolean {
  return t !== 'figurativa';
}

/** Una marca del pedido. `descripcion` y `sitioWeb` se cargan post-pago (paso 5),
 *  igual que el logo y sus medidas cuando el tipo lo requiere. */
export interface MarcaPedido {
  nombre: string;
  tipo?: TipoMarca;
  clases: number[];
  descripcion?: string;
  sitioWeb?: string;
  /** Enunciación de colores del logo (obligatoria en mixta y figurativa) */
  colores?: string;
  /** Medidas declaradas del signo, en cm, con un decimal */
  alto?: number | null;
  ancho?: number | null;
  /** Key del JPG en R2 (bucket de logos). Null hasta que se sube. */
  logoKey?: string | null;
}

// ── Titulares ─────────────────────────────────────────────
// Una marca puede tener más de un dueño (socios de un emprendimiento, un
// matrimonio, una sociedad y su fundador). El INPI pide el set completo de
// datos de CADA uno más su porcentaje de titularidad, y la suma tiene que dar
// exactamente 100.
//
// Un titular puede ser una PERSONA JURÍDICA. No es una segunda versión del
// pedido ni del poder: es una forma distinta de un mismo renglón, porque una
// marca puede ser de una persona humana y de una S.R.L. al 50/50 y eso sigue
// siendo un solo documento. Lo que cambia es qué datos tiene ese renglón.

export type TipoPersona = 'Humana' | 'Juridica';

/** Dónde y con qué número está inscripta la sociedad. Los tres son OPCIONALES
 *  y se imprimen sólo si están: una sociedad extranjera o en formación no los
 *  tiene, y "inscripta ante ___ bajo el número ___" a medio llenar se lee como
 *  un campo que alguien se olvidó de completar.
 *
 *  `numero` es texto libre a propósito: la IGJ identifica con una resolución
 *  ("Resolución Nº 134") y los registros provinciales con número y libro
 *  ("9659, libro 97"). Ninguna estructura más fina cubre a las dos.
 *
 *  A diferencia del representante, esto SÍ es un dato del contacto: es estable
 *  y se repite en cada trámite, así que viaja al portal Vigilante. */
export interface InscripcionTitular {
  registro: string;
  numero: string;
  /** Como la escribe el cliente (dd/mm/aaaa). No se parsea: va al documento. */
  fecha: string;
}

/** Quién firma por la sociedad y con qué carácter.
 *
 *  ⚠️ ES UN DATO DEL ACTO, NO DEL CONTACTO, y por eso vive en el pedido y en el
 *  PDF pero NO se manda al portal Vigilante. Cambia de un poder al siguiente:
 *  hoy firma la presidenta, el año que viene un apoderado, y es la misma
 *  sociedad. Guardarlo en la ficha del contacto haría que el segundo poder
 *  saliera con el firmante del primero. */
export interface RepresentanteTitular {
  nombre: string;
  /** DNI | Pasaporte. Sin esto es DNI, que es lo que eran todos los firmantes
   *  antes de que el checkout aceptara sociedades del exterior: el presidente
   *  de una S.A. uruguaya firma con su pasaporte. */
  tipoDoc?: string;
  /** Documento de quien firma. El de la PERSONA, no el de la sociedad: una
   *  sociedad no tiene documento, y reusar el campo `documento` del titular
   *  para esto deja el poder diciendo que la S.R.L. tiene DNI. */
  documento: string;
  /** Presidente · Socio Gerente · Apoderado · … (texto libre) */
  caracter: string;
  /** El poder previo del que saca sus facultades. Sólo se nombra si el carácter
   *  dice que es apoderado: un presidente las saca del estatuto, y citarle un
   *  poder afirmaría algo que el documento no sabe. Ver `esApoderado()`. */
  poder?: string;
}

/** Los caracteres que ofrece el formulario. Es una lista de atajos, no un
 *  cerrojo: el campo acepta cualquier cosa porque los estatutos inventan cargos
 *  ("Socio Administrador", "Director Titular") y bloquearlos mandaría a alguien
 *  que ya pagó a resolver su trámite por WhatsApp. */
export const CARACTERES_REPRESENTANTE = [
  'Presidente',
  'Presidenta',
  'Vicepresidente',
  'Socio Gerente',
  'Socia Gerente',
  'Administrador',
  'Administradora',
  'Director',
  'Directora',
  'Apoderado',
  'Apoderada',
  'Titular',
] as const;

/** Si el carácter dice que quien firma es apoderado hay que citar el poder del
 *  que saca sus facultades. Se busca la raíz sin distinguir mayúsculas ni
 *  género, así cubre "Apoderado", "Apoderada" y "Apoderado legal". */
export function esApoderado(caracter: string | undefined | null): boolean {
  return String(caracter ?? '').toLowerCase().includes('apoderad');
}

export interface DomicilioTitular {
  pais: string;
  calle: string;
  numero: string;
  piso?: string;
  depto?: string;
  localidad: string;
  codigoPostal: string;
  provincia: string;
}

/** Un titular del pedido, tal como se guarda en `completion.titulares`.
 *
 *  Los campos de persona humana (`apellido`, `documento`, `genero`,
 *  `estadoCivil`) y los de jurídica (`inscripcion`, `representante`) conviven
 *  en la misma interfaz, pero **sólo valen los del tipo que dice
 *  `tipoPersona`**: el resto queda vacío y no se manda a ningún lado. */
export interface TitularPedido {
  tipoPersona: TipoPersona;
  /** Persona humana: el nombre de pila. Jurídica: la RAZÓN SOCIAL completa
   *  (y `apellido` queda vacío — una sociedad no tiene). */
  nombre: string;
  apellido: string;
  genero: string;
  estadoCivil: string;
  nombreConyuge?: string;
  /** Sólo persona humana. Una sociedad no tiene documento: quien lo tiene es
   *  su firmante, y ése es `representante.documento`. */
  documento: { tipo: string; numero: string };
  /** Vacío en un titular del exterior: no tiene, y no se inventa. */
  cuit: string;
  /** Sólo del exterior, y opcional: la identificación tributaria de su país
   *  (el RUT uruguayo, el EIN). NO va en `cuit`: el CUIT es lo que deduplica
   *  contactos en el portal, y un RUT ahí lo cruzaría con cualquier otro. */
  idTributaria?: string;
  /** Adónde va el link para firmar la carta poder. Obligatorio en todos: es la
   *  única forma de completar el poder cuando el que llena el formulario no es
   *  el único dueño. */
  email: string;
  domicilio: DomicilioTitular;
  /** Sólo jurídica, y los tres campos opcionales dentro de ella. */
  inscripcion?: InscripcionTitular;
  /** Sólo jurídica, y obligatorio ahí: una sociedad no firma sola. */
  representante?: RepresentanteTitular;
  /** 0–100 con hasta dos decimales. La suma de todos da exactamente 100. */
  porcentaje: number;
  /** true en el titular que está completando el checkout: es el único que firma
   *  en el wizard. Al resto se le manda el link por email. */
  firmaAqui?: boolean;
}

/** Dos decimales: 3 titulares en partes iguales no cierran con enteros
 *  (33,34 + 33,33 + 33,33), y el INPI acepta el decimal. */
const PCT_FACTOR = 100;

export function redondearPorcentaje(n: number): number {
  return Math.round(n * PCT_FACTOR) / PCT_FACTOR;
}

/** Acepta coma o punto (el teclado en es-AR da coma). null si no es un
 *  porcentaje válido (fuera de 0–100 o no numérico). */
export function parsePorcentaje(raw: string): number | null {
  const n = parseFloat(String(raw ?? '').trim().replace('%', '').replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > 100) return null;
  return redondearPorcentaje(n);
}

/** "50" / "33,34" — sin decimales inútiles y con la coma de es-AR */
export function formatPorcentaje(n: number): string {
  return redondearPorcentaje(n).toLocaleString('es-AR', { maximumFractionDigits: 2 });
}

export function sumaPorcentajes(titulares: { porcentaje?: number }[]): number {
  return redondearPorcentaje(titulares.reduce((s, t) => s + (t.porcentaje ?? 0), 0));
}

/** Reparto en partes iguales que SIEMPRE suma 100: el resto del redondeo se lo
 *  come el primero. Es el valor por defecto al agregar o quitar un titular —
 *  el caso real es "mitad y mitad" y así nadie tiene que hacer la cuenta. */
export function repartirPorcentajes(n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor((100 / n) * PCT_FACTOR) / PCT_FACTOR;
  const partes = Array<number>(n).fill(base);
  partes[0] = redondearPorcentaje(100 - base * (n - 1));
  return partes;
}

/** "Ana Pérez" — el nombre con el que se identifica a un titular en avisos,
 *  emails y encabezados de tarjeta. */
export function nombreTitular(t: { nombre?: string; apellido?: string }): string {
  return `${String(t.nombre ?? '').trim()} ${String(t.apellido ?? '').trim()}`.trim();
}

/** Con qué se archiva el poder: el apellido del titular, o la razón social
 *  cuando es una sociedad. Una jurídica no tiene apellido, y sin esto su PDF
 *  quedaba nombrado sólo por la marca — que es justo lo que el nombre de
 *  archivo viene a evitar (se busca por cliente, no por marca). */
export function apellidoArchivo(
  t: { tipoPersona?: TipoPersona; nombre?: string; apellido?: string } | null | undefined,
): string {
  if (!t) return '';
  return t.tipoPersona === 'Juridica'
    ? String(t.nombre ?? '').trim()
    : String(t.apellido ?? '').trim();
}

// ── Logo: formato y medidas ───────────────────────────────
// El INPI acepta JPG/JPEG y pide ALTO y ANCHO en cm, con punto decimal. No
// declara mínimo ni máximo, así que el techo lo ponemos nosotros.

/** Lo que aceptamos que suba el cliente. Todo se convierte a JPG en el navegador. */
export const LOGO_ACCEPT = 'image/jpeg,image/png,image/webp';

/** Tope de resolución del JPG que generamos: hace que el peso deje de importar
 *  sin rechazarle el archivo a nadie. */
export const LOGO_MAX_PX = 2000;
export const LOGO_JPEG_QUALITY = 0.92;

/** Medida por defecto del lado mayor del signo, en cm. El otro lado sale de la
 *  proporción de la imagen. */
export const LOGO_CM_LADO_MAYOR = 5;
/** Techo nuestro, no del INPI */
export const LOGO_CM_MAX = 8;
export const LOGO_CM_MIN = 0.5;

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Medidas declaradas a partir de los píxeles de la imagen ya recortada.
 *  Son una declaración del tamaño de publicación, no una medición del archivo:
 *  lo único que tiene que ser cierto es la proporción. Por eso se fija el lado
 *  mayor en LOGO_CM_LADO_MAYOR y el menor se deriva. Nunca se usa el DPI del
 *  metadato: los PNG de Canva/Illustrator lo traen arbitrario. */
export function medidasDesdePx(anchoPx: number, altoPx: number): { alto: number; ancho: number } {
  if (!(anchoPx > 0) || !(altoPx > 0)) {
    return { alto: LOGO_CM_LADO_MAYOR, ancho: LOGO_CM_LADO_MAYOR };
  }
  const mayorPx = Math.max(anchoPx, altoPx);
  const menorPx = Math.min(anchoPx, altoPx);
  const menorCm = Math.max(LOGO_CM_MIN, round1(LOGO_CM_LADO_MAYOR * (menorPx / mayorPx)));
  return anchoPx >= altoPx
    ? { ancho: LOGO_CM_LADO_MAYOR, alto: menorCm }
    : { alto: LOGO_CM_LADO_MAYOR, ancho: menorCm };
}

/** "5" / "3.2" — el INPI usa punto decimal, no coma */
export function formatCm(n: number | null | undefined): string {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '';
  return String(round1(n));
}

/** Acepta coma o punto (el teclado en es-AR da coma) y devuelve null si no es
 *  un número válido dentro del rango. */
export function parseCm(raw: string): number | null {
  const n = parseFloat(String(raw).trim().replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return null;
  const v = round1(n);
  return v >= LOGO_CM_MIN && v <= LOGO_CM_MAX ? v : null;
}

/** Líneas facturables del pedido: la suma de las clases de todas las marcas.
 *  Marca A en 2 clases + Marca B en 2 clases = 4 líneas. */
export function contarLineas(marcas: { clases?: number[] }[]): number {
  return marcas.reduce((n, m) => n + (m.clases?.length ?? 0), 0);
}

/** Precios por clase que rigen un pedido. En uno ya creado son los de aquel
 *  día, no los de `PRICING`. */
export interface UnitPricing {
  honorarios: number;
  garantia: number;
  arancelInpi: number;
}

/** Totales del pedido para N líneas (marca × clase). Todos los conceptos
 *  escalan por línea, sin descuento por volumen. Con 0 líneas se muestra el
 *  precio de 1 (base del resumen antes de elegir clases).
 *  `honorariosUnit` pisa los honorarios por clase: lo usa una promo
 *  (`promos.ts`, `honorariosPromo`); sin él, los de `PRICING`. */
export function computeOrderPricing(lineas: number, garantia: boolean, honorariosUnit?: number) {
  const n = Math.min(MAX_LINEAS, Math.max(1, Math.floor(lineas) || 1));
  const honUnit = typeof honorariosUnit === 'number' && Number.isFinite(honorariosUnit)
    ? honorariosUnit : PRICING.honorarios;
  const honorarios = honUnit * n;
  const garantiaMonto = garantia ? PRICING.garantia * n : 0;
  const arancelInpi = PRICING.arancelInpi * n;
  // Tipado explícito: `PRICING` es `as const`, y sin esto los unitarios quedan
  // como los literales de hoy y ningún precio viejo entra en `OrderPricing`.
  const unit: UnitPricing = {
    honorarios: honUnit,
    garantia: PRICING.garantia,
    arancelInpi: PRICING.arancelInpi,
  };
  return {
    lineas: n,
    /** Alias legado: pedidos v1 (una sola marca) guardaban acá el N° de clases */
    clases: n,
    honorarios,
    garantia: garantiaMonto,
    arancelInpi,
    // A centavos: con un arancel con decimales la suma puede dar 119569.00000000001.
    total: Math.round((honorarios + garantiaMonto + arancelInpi) * 100) / 100,
    /** Precios unitarios vigentes al calcular. Van al snapshot del pedido
     *  (`payload.pricing`) para que al retomarlo se vea lo que se cobró y no la
     *  lista de precios de hoy. Ver `pricingDesdeSnapshot()`. */
    unit,
  };
}

export type OrderPricing = ReturnType<typeof computeOrderPricing>;

/** Rehidrata el pricing congelado de un pedido ya creado. Es la única forma
 *  correcta de mostrarle un importe a alguien que vuelve a su pedido: los
 *  precios de `PRICING` son los de HOY, y el cliente pagó los de aquel día.
 *
 *  Los snapshots anteriores a `unit` (todo pedido creado antes de agosto 2026)
 *  no traen los unitarios: se deducen dividiendo por las líneas. El único que
 *  no se puede deducir es la garantía cuando no se contrató —el monto es 0—, y
 *  ahí queda el precio de hoy, que solo alimenta el texto del upsell.
 *
 *  Devuelve null si no hay snapshot utilizable (pedido sin `pricing`): el
 *  llamador cae en el cálculo normal. */
export function pricingDesdeSnapshot(raw: unknown): OrderPricing | null {
  const s = raw as Record<string, unknown> | null | undefined;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const total = num(s?.total);
  if (!s || total === null) return null;

  const lineas = Math.max(1, Math.floor(num(s.lineas) ?? num(s.clases) ?? 1));
  const honorarios = num(s.honorarios) ?? 0;
  const garantia = num(s.garantia) ?? 0;
  const arancelInpi = num(s.arancelInpi) ?? 0;
  const unit = (s.unit ?? {}) as Record<string, unknown>;

  return {
    lineas,
    clases: lineas,
    honorarios,
    garantia,
    arancelInpi,
    total,
    unit: {
      honorarios: num(unit.honorarios) ?? honorarios / lineas,
      garantia: num(unit.garantia) ?? (garantia > 0 ? garantia / lineas : PRICING.garantia),
      arancelInpi: num(unit.arancelInpi) ?? arancelInpi / lineas,
    },
  };
}

/** "Clase 25" / "Clases 9, 25 y 35" / "Clase –" (placeholder) */
export function clasesTexto(clases: number[], vacio = 'Clase –'): string {
  if (clases.length === 0) return vacio;
  if (clases.length === 1) return `Clase ${clases[0]}`;
  const nums = [...clases].sort((a, b) => a - b);
  const last = nums.pop();
  return `Clases ${nums.join(', ')} y ${last}`;
}

/** "1 clase" / "4 clases en 2 marcas" — la unidad de precio del resumen */
export function lineasTexto(lineas: number, marcas: number): string {
  const l = `${lineas} ${lineas === 1 ? 'clase' : 'clases'}`;
  return marcas > 1 ? `${l} en ${marcas} marcas` : l;
}

/** Cuenta para el pago por transferencia (alternativa a Mercado Pago).
 *  Se muestra en el paso 4, en el banner del paso 5, en la confirmación y en el
 *  email al cliente: el usuario transfiere después, desde su home banking. */
export const TRANSFERENCIA = {
  alias: 'ALFIL.MARCO.PAPEL',
  titular: 'Michael Alan Simmons',
  banco: 'Banco Galicia',
} as const;

/** Datos del apoderado que figura en la carta poder */
export const APODERADO = {
  tratamiento: 'Dr.',
  nombre: 'Michael Alan Simmons',
  dni: '38.536.168',
  cuit: '20-38536168-9',
  domicilio: 'Juan Francisco Seguí 4635, Ciudad Autónoma de Buenos Aires',
} as const;

// Los números y los mensajes de WhatsApp viven en src/lib/wa.ts, que es el
// contrato con el parser de atribución del CRM. No los redefinas acá.

export const PROVINCIAS = [
  'Buenos Aires', 'Catamarca', 'Chaco', 'Chubut',
  'Ciudad Autónoma de Buenos Aires', 'Córdoba', 'Corrientes',
  'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja',
  'Mendoza', 'Misiones', 'Neuquén', 'Río Negro', 'Salta',
  'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe',
  'Santiago del Estero', 'Tierra del Fuego', 'Tucumán',
] as const;

// ── Titulares del exterior ────────────────────────────────
// Un titular puede vivir fuera de Argentina. Para el INPI eso cambia tres
// cosas: no tiene CUIT (las sociedades del exterior figuran sin él, y las
// personas con el pasaporte en el campo de documento), su domicilio no tiene
// provincia (el portal la oculta y la región va dentro de la localidad), y su
// documento es el PASAPORTE — el formulario del INPI no tiene cédula
// extranjera. El domicilio legal en Argentina lo constituye el estudio: al
// cliente no se le pide nada para eso.

/** Los países tal como los nombra el portal Vigilante: el NOMBRE en español,
 *  no el código. Argentina va primero porque es casi todos los casos; los
 *  vecinos después, porque son casi todos los demás. */
export const PAISES = [
  'Argentina',
  'Uruguay', 'Chile', 'Paraguay', 'Brasil', 'Bolivia', 'Perú',
  'Afganistán', 'Albania', 'Alemania', 'Andorra', 'Angola', 'Antigua y Barbuda',
  'Arabia Saudita', 'Argelia', 'Armenia', 'Australia', 'Austria', 'Azerbaiyán',
  'Bahamas', 'Bangladés', 'Barbados', 'Baréin', 'Bélgica', 'Belice', 'Benín',
  'Bielorrusia', 'Bosnia y Herzegovina', 'Botsuana', 'Brunéi', 'Bulgaria',
  'Burkina Faso', 'Burundi', 'Bután', 'Cabo Verde', 'Camboya', 'Camerún',
  'Canadá', 'Catar', 'Chad', 'China', 'Chipre', 'Colombia', 'Comoras',
  'Corea del Norte', 'Corea del Sur', 'Costa de Marfil', 'Costa Rica', 'Croacia',
  'Cuba', 'Dinamarca', 'Dominica', 'Ecuador', 'Egipto', 'El Salvador',
  'Emiratos Árabes Unidos', 'Eritrea', 'Eslovaquia', 'Eslovenia', 'España',
  'Estados Unidos', 'Estonia', 'Esuatini', 'Etiopía', 'Filipinas', 'Finlandia',
  'Fiyi', 'Francia', 'Gabón', 'Gambia', 'Georgia', 'Ghana', 'Granada', 'Grecia',
  'Guatemala', 'Guinea', 'Guinea-Bisáu', 'Guinea Ecuatorial', 'Guyana', 'Haití',
  'Honduras', 'Hong Kong', 'Hungría', 'India', 'Indonesia', 'Irak', 'Irán', 'Irlanda',
  'Islandia', 'Islas Marshall', 'Islas Salomón', 'Israel', 'Italia', 'Jamaica',
  'Japón', 'Jordania', 'Kazajistán', 'Kenia', 'Kirguistán', 'Kiribati', 'Kuwait',
  'Laos', 'Lesoto', 'Letonia', 'Líbano', 'Liberia', 'Libia', 'Liechtenstein',
  'Lituania', 'Luxemburgo', 'Macedonia del Norte', 'Madagascar', 'Malasia',
  'Malaui', 'Maldivas', 'Malí', 'Malta', 'Marruecos', 'Mauricio', 'Mauritania',
  'México', 'Micronesia', 'Moldavia', 'Mónaco', 'Mongolia', 'Montenegro',
  'Mozambique', 'Myanmar', 'Namibia', 'Nauru', 'Nepal', 'Nicaragua', 'Níger',
  'Nigeria', 'Noruega', 'Nueva Zelanda', 'Omán', 'Países Bajos', 'Pakistán',
  'Palaos', 'Palestina', 'Panamá', 'Papúa Nueva Guinea', 'Polonia', 'Portugal',
  'Puerto Rico', 'Reino Unido', 'República Centroafricana', 'República Checa',
  'República del Congo', 'República Democrática del Congo',
  'República Dominicana', 'Ruanda', 'Rumania', 'Rusia', 'Samoa',
  'San Cristóbal y Nieves', 'San Marino', 'San Vicente y las Granadinas',
  'Santa Lucía', 'Santo Tomé y Príncipe', 'Senegal', 'Serbia', 'Seychelles',
  'Sierra Leona', 'Singapur', 'Siria', 'Somalia', 'Sri Lanka', 'Sudáfrica',
  'Sudán', 'Sudán del Sur', 'Suecia', 'Suiza', 'Surinam', 'Tailandia', 'Taiwán',
  'Tanzania', 'Tayikistán', 'Timor Oriental', 'Togo', 'Tonga', 'Trinidad y Tobago',
  'Túnez', 'Turkmenistán', 'Turquía', 'Tuvalu', 'Ucrania', 'Uganda', 'Uzbekistán',
  'Vanuatu', 'Venezuela', 'Vietnam', 'Yemen', 'Yibuti', 'Zambia', 'Zimbabue',
] as const;

function sinAcentos(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** El nombre del país como lo tiene la lista (con sus acentos), o el texto tal
 *  cual si no está: un país que no reconocemos no se descarta, se manda como
 *  vino y el portal avisa si no lo conoce. Vacío es Argentina — es lo que eran
 *  todos los titulares antes de que esto existiera. */
export function paisCanonico(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s) return 'Argentina';
  const k = sinAcentos(s);
  return PAISES.find(p => sinAcentos(p) === k) ?? s;
}

/** El titular vive fuera de Argentina: sin CUIT, sin provincia, con pasaporte. */
export function esDelExterior(pais: unknown): boolean {
  return sinAcentos(paisCanonico(pais)) !== 'argentina';
}

/** Tipo de documento con el que se identifica a alguien del exterior. Es el
 *  único del formulario del INPI que sirve fuera de Argentina; un argentino que
 *  vive afuera puede igual elegir DNI, y se respeta. */
export const DOC_EXTERIOR = 'Pasaporte';

// ── Prioridad (Convenio de París, art. 4) ─────────────────
// Quien presentó la marca en otro país de la Unión puede presentarla acá dentro
// de los 6 meses con la fecha de aquella presentación.
//
// Lo que se reclama es una SOLICITUD DE ORIGEN concreta, y una marca puede tener
// varias: hay oficinas donde se presenta una solicitud por clase, y entonces
// cada clase tiene su número, su fecha y su certificado. Una clase acá es un
// trámite, y un trámite tiene UNA prioridad: las clases de dos solicitudes de
// origen de la misma marca no se pisan.
//
// El certificado de prioridad lo emite la oficina de origen y tiene que estar
// en el expediente ANTES de que el INPI ordene publicar: si no, la marca sale
// publicada "SIN PRIORIDAD" y no se vuelve a publicar. Por eso no se exige para
// pagar —muchos todavía no lo tienen—, pero se avisa.

export const PRIORIDAD_MESES = 6;

/** Tope por PDF de la prioridad (certificado o traducción). La API del portal
 *  acepta 10 MB por archivo pero 8 MB por pedido entero, y el alta lleva además
 *  el poder y los logos: uno de 10 MB no entraría nunca. Un certificado
 *  escaneado ronda 1 MB. */
export const PRIORIDAD_MAX_BYTES = 4 * 1024 * 1024;

/** Una solicitud de origen, tal como la declara el cliente en el paso 5.
 *  `fecha` en AAAA-MM-DD: es lo que pide la API y lo que da un
 *  `<input type="date">`. */
export interface PrioridadMarca {
  /** Identificador estable dentro de la marca. Nombra los PDF en R2: el índice
   *  no sirve, porque quitar una solicitud corre las demás y cada una quedaría
   *  con el certificado de otra. */
  id: string;
  pais: string;
  numero: string;
  fecha: string;
  /** Subconjunto de las clases de la marca, sin repetir ninguna de otra
   *  solicitud de origen de la misma marca. */
  clases: number[];
}

/** Lo que vale como `id` de una solicitud de origen: va dentro de una key de R2. */
export function idPrioridadValido(id: unknown): id is string {
  return typeof id === 'string' && /^[a-z0-9]{1,12}$/.test(id);
}

/** El último día para reivindicar la prioridad de una presentación del
 *  `fecha` (AAAA-MM-DD). Null si la fecha no es válida. */
export function vencimientoPrioridad(fecha: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fecha ?? '').trim());
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCMonth() !== +m[2] - 1) return null; // 2026-02-31
  d.setUTCMonth(d.getUTCMonth() + PRIORIDAD_MESES);
  return d;
}

/** Pasaron los 6 meses. No bloquea nada —el estudio lo revisa—, sólo avisa. */
export function prioridadVencida(fecha: string, hoy: Date = new Date()): boolean {
  const v = vencimientoPrioridad(fecha);
  if (!v) return false;
  const hoyUtc = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return hoyUtc > v.getTime();
}

/** "06/10/2026" para mostrar una fecha AAAA-MM-DD. */
export function fechaCorta(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? '').trim());
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso ?? '');
}

export function formatARS(n: number): string {
  return '$' + n.toLocaleString('es-AR');
}

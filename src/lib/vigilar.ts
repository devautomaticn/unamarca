// Alta de la vigilancia de marcas paga (/vigilar). Lo comparten la página y
// sus dos rutas (/api/vigilar y /api/vigilar/confirmar).
//
// El precio es sólo el que se MUESTRA: el que se cobra es el del plan de
// suscripción de Mercado Pago (secret `VIGILANCIA_PLAN_URL`). Si cambia uno,
// cambiar el otro.
export const VIGILAR_PRECIO = 15000;
export const VIGILAR_MAX_MARCAS = 5;

export const TOKEN_RE = /^[a-f0-9]{32}$/;
/** Token del link precargado (`/vigilar?p=…`): 16 caracteres base64url, 96 bits. */
export const PRECARGA_RE = /^[A-Za-z0-9_-]{16}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface MarcaVigilada {
  nombre: string;
  /** El acta o las actas, como las escribió el cliente. Opcional. */
  dato: string;
}

/** Lo que trae un link precargado: los mismos campos del formulario. */
export interface Precarga {
  nombre: string;
  cuit: string;
  email: string;
  whatsapp: string;
  marcas: MarcaVigilada[];
}

export const pesos = (n: number) => '$' + n.toLocaleString('es-AR');

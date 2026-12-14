// Alta de la vigilancia de marcas paga (/vigilar). Lo comparten la página y
// sus dos rutas (/api/vigilar y /api/vigilar/confirmar).
//
// El precio es sólo el que se MUESTRA: el que se cobra es el del plan de
// suscripción de Mercado Pago (secret `VIGILANCIA_PLAN_URL`). Si cambia uno,
// cambiar el otro.
export const VIGILAR_PRECIO = 15000;
export const VIGILAR_MAX_MARCAS = 5;

export const TOKEN_RE = /^[a-f0-9]{32}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface MarcaVigilada {
  nombre: string;
  /** Acta, registro o clase: lo que el cliente tenga a mano. Opcional. */
  dato: string;
}

export const pesos = (n: number) => '$' + n.toLocaleString('es-AR');

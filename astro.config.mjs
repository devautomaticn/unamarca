import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import cloudflare from '@astrojs/cloudflare';
import { remarkPrecios } from './src/lib/remarkPrecios';
import { remarkCtaBlog } from './src/lib/remarkCtaBlog';

export default defineConfig({
  site: 'https://unamarca.com.ar',
  // Los posts escriben `{{HONORARIOS}}`, `{{TOTAL}}`, etc. y el plugin los
  // resuelve contra PRICING al buildear, para que un aumento no deje un
  // artículo cotizando el precio viejo. El frontmatter se resuelve aparte, en
  // `src/content/config.ts`. Ver `src/lib/precios.ts`.
  // remarkCtaBlog mete el bloque de WhatsApp a mitad de cada post (ver el
  // porqué en el archivo).
  markdown: { remarkPlugins: [remarkPrecios, remarkCtaBlog] },
  integrations: [
    sitemap({
      // /guia/ es privada: se vende por WhatsApp, no se linkea desde ningún
      // lado y va con noindex. Fuera del sitemap.
      // /carta-poder es lo mismo: una herramienta que se le manda por link a un
      // cliente puntual para rehacer un poder, no una página del sitio.
      // /firmar/<token> también: el link se lo mandamos por email a un cotitular
      // para que firme, y el token es la credencial.
      // /formularioregistro es intake manual por WhatsApp (spec_self_checkout.md):
      // estaba en el sitemap sin un solo enlace interno, con 352 palabras y un
      // H1 "Registro de Marca" compitiendo por el término de la home. Google la
      // tenía en "Descubierta: actualmente sin indexar" y nunca la rastreó.
      // /formulario-terminos es el mismo caso: intake de términos y privacidad.
      // /vigilar es el alta paga de la vigilancia: se manda por WhatsApp y no se
      // enlaza desde el sitio (a quien registra con nosotros le va incluida).
      filter: (page) =>
        !page.includes('/whatsapp/') &&
        !page.includes('/wa-catalog.json') &&
        !page.includes('/carta-poder') &&
        !page.includes('/formularioregistro') &&
        !page.includes('/formulario-terminos') &&
        !page.includes('/vigilar') &&
        !page.includes('/firmar/') &&
        !page.includes('/guia/'),
    }),
  ],
  // El sitio sigue siendo estático: todas las páginas públicas se prerenderizan
  // al buildear y el SEO no cambia. El adaptador está para las rutas que sí
  // necesitan servidor, que llevan `export const prerender = false`:
  // `/api/**` y `/guia/[token]` (los tokens nacen cuando alguien compra, no
  // cuando corre el build).
  //
  // ⚠️ Ya no existe `functions/`: con el adaptador, Cloudflare Pages entra en
  // modo avanzado (`_worker.js`) e ignora por completo ese directorio. Las
  // Pages Functions se migraron a `src/pages/api/**` el 2026-08-17. No volver a
  // crear `functions/`: no se ejecutaría.
  // Astro bloquea por defecto los POST cuyo `origin` no coincide con el sitio,
  // como protección CSRF de formularios. Acá estorba: nuestras rutas son APIs
  // JSON que llaman sistemas externos (el webhook de Mercado Pago, el agente de
  // WhatsApp) y cada una tiene su propia autenticación — HMAC en el webhook,
  // Bearer en las de la guía. Con esto activado, un webhook de MP sin
  // `Content-Type: application/json` se comía un 403 antes de llegar al código.
  // La única página por-request que tenemos (/guia/[token]) no postea formularios.
  security: { checkOrigin: false },

  output: 'static',
  adapter: cloudflare({ imageService: 'passthrough' }),
});

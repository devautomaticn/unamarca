# UnaMarca — Project Documentation

## Overview

Static site for **UnaMarca**, a trademark registration service in Argentina
(Servicio de registro de marcas en Argentina). Built with Astro, deployed as a
fully static site.

**Live domain:** `https://unamarca.com.ar`

---

## Tech Stack

| Layer       | Technology                                |
|-------------|-------------------------------------------|
| Framework   | [Astro](https://astro.build) v5           |
| Rendering   | Static (SSG) — zero client-side JS        |
| Content     | Astro Content Collections (glob loader)   |
| Styling     | Vanilla CSS (`src/styles/global.css`)     |
| Sitemap     | `@astrojs/sitemap` — auto-generated       |
| Fonts       | Inter via Google Fonts                    |

---

## Project Structure

```
/
├── public/
│   ├── favicon.svg          # Site favicon
│   └── robots.txt           # Points crawlers to sitemap
│
├── src/
│   ├── content/
│   │   ├── config.ts        # Content collection schema (blog)
│   │   └── blog/            # ← One .md file per blog post
│   │       └── [slug].md
│   │
│   ├── layouts/
│   │   └── BaseLayout.astro # Shared layout: <head>, header, footer
│   │
│   ├── pages/
│   │   ├── index.astro      # Landing page (/)
│   │   └── blog/
│   │       ├── index.astro  # Blog listing (/blog)
│   │       └── [slug].astro # Individual post (/blog/[slug])
│   │
│   └── styles/
│       └── global.css       # All styles (no CSS modules / Tailwind)
│
├── astro.config.mjs          # Astro config — site URL + integrations
├── package.json
└── CLAUDE.md                 # This file
```

---

## How to Add a New Blog Post

1. Create a new file in `src/content/blog/` named with the exact URL slug:
   ```
   src/content/blog/mi-nuevo-articulo.md
   ```

2. Add the required frontmatter at the top:
   ```yaml
   ---
   title: "Título del artículo"
   description: "Meta description del artículo (150–160 caracteres ideales)"
   pubDate: 2026-03-01
   tags: []
   ---
   ```

3. Write the post content in Markdown below the frontmatter.

4. The post will automatically appear at `/blog/mi-nuevo-articulo` and be
   included in the sitemap on the next build.

**Rules for slugs:**
- Use only lowercase letters, numbers, and hyphens
- No spaces, no accented characters, no trailing slashes
- The slug in the filename **is** the final URL — do not change it after publishing

### El precio del registro es un total fijo

Lo que se fija es `TOTAL_POR_CLASE` (`src/lib/checkout/constants.ts`), que es lo
que prometen los anuncios. Los honorarios son ese total menos el arancel del
INPI y **no se escriben a mano**: cuando el workflow sube el arancel, bajan los
honorarios. Para cambiar el precio hay que cambiar también los anuncios y
`venta_total` en la config del CRM de Sofía (repo vigilant, #322).

### Precios dentro de un post

**Nunca escribas un precio nuestro a mano en un .md.** Usá los tokens, que se
resuelven contra `PRICING` al buildear: así un aumento no deja un artículo
cotizando el precio viejo (que fue exactamente lo que pasó en agosto 2026).

| Token | Vale |
|---|---|
| `{{HONORARIOS}}` / `{{HONORARIOS_2}}` | honorarios por clase / por 2 clases |
| `{{GARANTIA}}` | Garantía de Devolución por clase |
| `{{ARANCEL}}` / `{{ARANCEL_2}}` | arancel del INPI |
| `{{TOTAL}}` / `{{TOTAL_2}}` | lo que paga el cliente (honorarios + arancel) |
| `{{UMAPI}}` | valor de 1 UMAPI |
| `{{ARANCEL_POSICION}}` | excedente por posición del nomenclador (>20) |
| `{{VIGENCIA}}` | `"agosto 2026"`, el mes del valor UMAPI publicado |

- Andan en el cuerpo **y** en el frontmatter (`title`, `description`, `faqs`),
  así que también alcanzan a la meta description y al JSON-LD de `FAQPage`.
- El catálogo está en `src/lib/precios.ts`. El cuerpo lo resuelve
  `src/lib/remarkPrecios.ts` (plugin de remark) y el frontmatter, un
  `.transform()` en `src/content/config.ts`.
- **Un token mal escrito rompe el build a propósito.** Es preferible a publicar
  `{{HONORARIOOS}}` en la página de precio y que lo indexe Google.
- Los tres tokens del INPI (`{{ARANCEL}}`, `{{UMAPI}}`, `{{ARANCEL_POSICION}}`)
  salen del snapshot que se baja del portal, no de `PRICING`. **Nunca escribas
  un arancel a mano en un post**: se actualiza todos los meses. Ver más abajo.

---

## Local Development

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # Build to ./dist/
npm run preview   # Preview the built site
```

`build` corre con `--force` (limpia la caché de la content layer). No es un
capricho: los posts resuelven precios desde `PRICING` al buildear, y la caché
de `.astro/` sólo se invalida cuando cambia el .md — un cambio de precio en
`constants.ts` dejaba los artículos con el importe viejo. El sitio buildea en
dos segundos, así que la caché no compra nada.

---

## Hosting & Deployment

**Platform:** Cloudflare Pages (free tier)
**Git repo:** `https://github.com/devautomaticn/unamarca`
**Pages dashboard:** Cloudflare → Workers & Pages → `unamarca`

### How deploys work

Every push to the `main` branch triggers an automatic deployment:

1. Cloudflare detects the push
2. Runs `npm run build` (output: `./dist/`)
3. Deploys the static files globally — live in ~1–2 minutes

**You never need to manually deploy.** Just push to `main`.

### Deploy workflow

```bash
# Make your changes, then:
git add .
git commit -m "describe what you changed"
git push
```

Watch the deployment at: Cloudflare dashboard → Workers & Pages → unamarca → Deployments

### DNS & infrastructure

| Record | Type | Points to |
|--------|------|-----------|
| `unamarca.com.ar` | CNAME | `unamarca.pages.dev` (Cloudflare Pages) |
| `www.unamarca.com.ar` | CNAME | `unamarca.pages.dev` (Cloudflare Pages) |
| `vigilante.unamarca.com.ar` | A | `46.224.159.63` (Hetzner VPS) |

- **DNS managed by:** Cloudflare (nameservers: `evangeline.ns.cloudflare.com`, `harley.ns.cloudflare.com`)
- **Domain registered at:** NIC Argentina (`nic.ar`)
- **SSL:** Automatic via Cloudflare

### Redirects

Old WordPress URLs redirect to new `/blog/` paths via `public/_redirects`.
If new blog posts need redirects, add them there in the format:
```
/old-slug /blog/new-slug 301
```

---

## ⚠️ WhatsApp Messages Are a Contract

Every WhatsApp link on the site prefills a message from the catalog in
`src/lib/wa.ts`. The CRM matches those exact strings to attribute where each
conversation came from (issue #64).

**Changing a message text does not break the build or any test — it breaks
attribution silently.** Contacts stop being counted as "Web" and start landing
in "no match".

Rules:
- Never write a `wa.me` URL by hand. Use `waHref('<context>')` or one of the
  builders in `src/lib/wa.ts`.
- The floating button takes its message from the `waContext` prop on
  `<BaseLayout>`. A new page without it falls back to `float_generic`.
- The gtag `source` must equal the catalog key, so GA4 and the CRM join on the
  same value. (Exception: the EN landing has two CTAs sharing one message —
  they keep `en_landing` / `en_landing_final`.)
- Bump `CATALOG_VERSION` when you change, add, or remove a message, **and tell
  the CRM project**. Their parser works on a copy of the catalog that they
  refresh by hand, not on the live URL: in September 2026 their copy was two
  versions behind and two messages were arriving unattributed.
- `registrar_multiclase` (una marca en más de `MAX_CLASES` clases) y
  `registrar_multimarca` (más de `MAX_MARCAS` marcas en un pedido) llevan un
  número en el texto: se matchean por prefijo, no exacto.
- Never delete an entry from `WA_LEGACY`. Old messages keep arriving from
  cached pages, saved chats and shared links.

The catalog is published at `/wa-catalog.json` (generated at build time from
`src/lib/wa.ts` by `src/pages/wa-catalog.json.ts`) so the CRM parser reads it
instead of hardcoding the strings. Do not remove that endpoint.

### El canal viaja en el saludo (`Hola!` / `Buenas!`)

El catálogo dice de qué **sección** salió un mensaje, no por qué **canal** llegó
el visitante. Para Google Ads eso se resuelve con el saludo: quien hizo clic en
un anuncio manda el mismo mensaje con `Buenas!` en vez de `Hola!`. El contrato
con el CRM está en `docs/spec_wa_canal.md` — **ese archivo es el que se comparte
con el otro proyecto**.

- **La emisión está prendida desde el 2026-09-29** (`WA_CANAL_EMITIR` en
  `src/lib/waCanal.ts`). Apagarla o volver a prenderla es un cambio de contrato:
  sube `CATALOG_VERSION` y se le avisa al CRM el mismo día, porque escriben
  `sin_anuncio` sólo cuando su copia del catálogo dice `emitting: true`. Prenderlo antes
  manda a "sin match" a todo contacto que llegue por un anuncio, y no falla
  ningún build.
- Las variantes no se escriben a mano: salen de la regla (`varianteCanal()`) y
  se publican en `messages[].variants` del catálogo.
- **Ningún mensaje puede arrancar con `Buenas`.** El CRM lo tomaría por un
  contacto de Google Ads. `buildCatalogExport()` corta el build si pasa.
- **Un mensaje nuevo en español tiene que arrancar con `Hola! `** (con el espacio).
  Si no, no tiene variante y quien llegue por un anuncio sale con el mensaje
  base, sin canal.
- El link se cambia **en el clic**, con un listener en el documento
  (`src/lib/origenCliente.ts`). Por eso también alcanza a los links que el
  checkout y el verificador arman en el navegador.
- El canal sale de la cookie `um_canal`, que escribe `/api/origen`. Vence a los
  90 días del clic en el anuncio, no de la última visita.
- Para probar cómo sale un mensaje, entrar con `?gclid=prueba`. Si la emisión
  está apagada, antes `localStorage.setItem('um-canal-prueba', '1')`.
- Quedan afuera los mensajes en inglés y los de la sección `Ads` (los prellena
  Meta).

---

## Origen del pedido: de qué canal vino cada compra

GA4 separa Google Ads de orgánico, pero en totales. Para saber de dónde vino
**este** pedido, cada uno guarda su origen en `orders.payload.origen` y lo
muestra en los dos emails al estudio ("Pago aprobado" y "Solicitud completada").

```
cualquier página ──► POST /api/origen ──► cookie um_origen (90 días)
                                               │
POST /api/checkout/order ◄─────────────────────┘  payload.origen
```

- Todo vive en `src/lib/origen.ts` (la lógica, pura), `src/lib/origenCliente.ts`
  (el script de las páginas) y `src/pages/api/origen.ts`.
- Se guardan **tres toques**: `primero`, `ultimo` y `anuncio` (el último clic
  pago). El tercero existe porque quien hace clic en un anuncio y vuelve a la
  semana buscando "unamarca" tiene como último ingreso una búsqueda orgánica.
- **`origen: null` es "no se sabe", no "orgánico".** Una visita directa, una
  compra desde otro dispositivo, una cookie bloqueada y todos los pedidos
  anteriores al 2026-09-29 se ven iguales.
- **La cookie la escribe el servidor, no `document.cookie`.** Safari recorta a
  24 horas las cookies escritas por JavaScript cuando la visita llega con un
  `gclid` en la URL, que es justo el caso que hay que medir.
- El wizard no manda el origen ni lo ve (la cookie es `HttpOnly`): el servidor
  lo lee del header. Un `origen` en el cuerpo del pedido se ignora.
- Una visita directa o una navegación interna **no llama al endpoint**. Tampoco
  cuenta como ingreso volver de Mercado Pago.
- De la URL se guarda sólo el path y del referrer sólo el host: el query de un
  deep link a `/registrar` lleva la marca, el email y el teléfono.
- **Una página que no use `BaseLayout` tiene que importar `registrarOrigen()` a
  mano**, como hace `/whatsapp`. Sin eso, un anuncio que apunte ahí no deja
  rastro.
- El `gclid` que sale en el email es el que pide Google Ads para importar la
  venta como conversión offline.

Para ver los pedidos por canal en D1:

```sql
SELECT ref, created_at, status,
       json_extract(payload, '$.origen.ultimo.canal')  AS ultimo,
       json_extract(payload, '$.origen.anuncio.canal') AS anuncio,
       json_extract(payload, '$.origen.anuncio.gclid') AS gclid
FROM orders ORDER BY created_at DESC;
```

**Esto cubre el checkout, no WhatsApp.** Para WhatsApp el canal viaja en el
saludo del mensaje (ver "El canal viaja en el saludo", más arriba), y sale de la
misma cookie.

El clic en un anuncio **vence a los 90 días** aunque la cookie siga viva: se
renueva con cada ingreso, así que a quien vuelve todos los meses no se le
vencería nunca (`vigente()` en `src/lib/origen.ts`).

### ⚠️ El snippet de gtag lleva `is:inline`

Sin ese atributo Astro empaqueta el `<script>` como módulo y `gtag` deja de ser
una función global. **No rompe el build ni se ve en la página**: GA4 sigue
contando páginas vistas, pero cada `gtag('event', …)` tira `ReferenceError` y no
llega el evento (`whatsapp_click`, `purchase`, el funnel del checkout). Se
detectó y arregló el 2026-09-29. Para comprobarlo, en la consola del sitio:
`typeof gtag` tiene que dar `"function"`.

Lo que no cierra: Google Ads registró 25 conversiones `whatsapp_click` entre
abril y el 2026-08-06, con el snippet ya roto. Ese evento llegaba a GA4 por
otro camino, probablemente una regla "crear evento" en GA4 a partir del `click`
saliente a `wa.me`. **Si esa regla existe, desde el arreglo cada clic cuenta
doble en GA4** (en Ads no, porque la acción cuenta una por clic). Hay que
mirarlo en GA4 → Administrar → Eventos → Crear eventos.

---

## Visitas al link del agente de WhatsApp (`visitas_link`)

El pedido recién existe en D1 cuando el cliente aprieta pagar (paso 4). Lo de
antes —si abrió el link que le mandó Sofía, hasta qué paso llegó— no quedaba
en ningún lado que se pudiera cruzar con la charla del CRM. Desde octubre de
2026 dos de cada tres que reciben el link no arman pedido; esto es para saber
dónde se van.

```
link de Sofía (?tel=…) ──► empezarVisita()  ──► POST /api/checkout/visita {sid, paso, tel}
cada goTo(paso)        ──► visita(paso)     ──► POST /api/checkout/visita {sid, paso}
createOrder() ok       ──► visita('4', ref) ──► POST /api/checkout/visita {sid, paso, ref}
```

- Lógica pura en `src/lib/visitas.ts`, tabla en `src/lib/server/visitas.ts`,
  ruta en `src/pages/api/checkout/visita.ts`.
- **Sólo las visitas que entran con `?tel=`**, que es el deep link del agente.
  El resto de `/registrar` se mide en el funnel de GA4.
- Una fila por **pestaña** (`sid` en `sessionStorage`, sobrevive la ida a
  Mercado Pago, así que también cuenta los pasos del post-pago). Abrir el link
  dos veces en pestañas distintas son dos filas: por cliente, `MAX(paso_max)`
  agrupando por `tel`.
- `tel` son los **últimos 10 dígitos**, como cruza el CRM. `paso_max` nunca baja
  (`done` = 8). `ref` aparece cuando el paso de pago creó el pedido.
- Sin el aviso de llegada (con `tel`) un paso suelto no crea fila.
- La ruta es abierta como `/api/origen`: valida la forma, no lee ni devuelve
  nada, y un error de D1 nunca llega al wizard.

Desde el CRM se lee con `clearance_agent/checkout_d1.py` (sólo SELECT):

```sql
SELECT tel, MIN(llegada_at) AS abrio, MAX(paso_max) AS llego, MAX(ref) AS pedido
FROM visitas_link GROUP BY tel ORDER BY abrio DESC;
```

---

## Los aranceles del INPI se actualizan solos

El INPI cobra en **UMAPI** (Res. 75/2026) y el valor en pesos de la UMAPI se
ajusta **todos los meses** por IPC. Antes el número estaba escrito a mano en seis
archivos y se actualizaba de memoria: cada mes que nos olvidábamos, la página de
precio —la de más tráfico del sitio— cotizaba el arancel del mes pasado.

Ahora no hay nada que hacer a mano. `.github/workflows/aranceles-inpi.yml` corre
todos los días a las 9 de la mañana, `scripts/actualizar-aranceles.mjs` baja el
valor vigente del portal del INPI y, si cambió, commitea. El push dispara el
deploy y el sitio entero sale con el número nuevo.

```
portal del INPI ──► scripts/actualizar-aranceles.mjs
                      ├─► src/data/aranceles-inpi.json   (tabla completa + histórico)
                      │     └─► /aranceles-inpi          (la página)
                      │     └─► {{UMAPI}}, {{ARANCEL_POSICION}}
                      └─► src/data/arancel-vigente.ts    (dos números)
                            └─► PRICING.arancelInpi      (/registrar, {{ARANCEL}}, {{TOTAL}})
```

- **Los dos archivos de `src/data/` son generados. No los edites**: la próxima
  corrida los pisa. Para forzar una actualización, `npm run aranceles`.
- Son dos y no uno porque `constants.ts` termina en el bundle del navegador del
  checkout: de ahí solo puede colgar el módulo chico, no los 40 KB de la tabla.
- **El script corta con error antes que escribir un dato dudoso.** Verifica que
  el valor UMAPI del HTML por la cantidad de UMAPIs del trámite dé el importe
  que manda el endpoint; si no cierra (pasa el día que el INPI actualiza a
  medias), no escribe nada y reintenta al día siguiente.
- El mes de vigencia **no sale del calendario** sino del aviso del propio INPI
  ("a partir del 01/09/2026…"): el portal a veces tarda un par de días en dar
  vuelta la página, y el reloj nos haría guardar el valor de agosto como si
  fuera de septiembre.
- **El histórico es lo único irrecuperable**: el portal publica el valor de hoy
  y nada más. `historial[]` solo se agrega, nunca se reescribe. Si se pierde, los
  meses viejos no se pueden volver a bajar (los de junio y julio 2026 salieron
  de copias archivadas del portal).

---

## Reseñas de clientes (home + `/resenas/`)

Las reseñas salen del portal Vigilante (workspace 2), no se escriben a mano.
`.github/workflows/resenas.yml` corre todos los días a las 9:30,
`scripts/actualizar-resenas.mjs` llama a `GET /api/ext/v1/resenas` y, si cambió
algo, regenera `src/data/resenas.json` y commitea. El push dispara el deploy.

```
portal Vigilante ──► scripts/actualizar-resenas.mjs ──► src/data/resenas.json
                                                         ├─► home: las 3 más nuevas
                                                         └─► /resenas/: todas
```

- **Qué se publica lo decide el portal**: toda reseña en la que el cliente marcó
  que se puede publicar (sin moderación previa, decisión de Mike 2026-11-06).
  De esas, el script se queda **sólo con las de 5 estrellas** (decisión de
  Mike, mismo día); por eso no se muestra un promedio.
  Para bajar una: `moderacion='rechazada'` en `resenas` de portal.db, y correr
  el workflow a mano (`workflow_dispatch`).
- **La firma viene armada** («Nombre I.»): el nombre completo no sale del
  portal. Si viene `null` (el contacto no tiene apellido cargado) se muestra
  «Cliente de UnaMarca»; se arregla cargando el apellido en el portal.
- **Cada acta linkea a `vigilante.com.ar/inpi/acta/<n>`**, el mismo redirect
  que usa `/verificar-marca` (la ficha del INPI sólo acepta POST).
- **Secret `VIGILANTE_RESENAS_KEY`** (GitHub, no Cloudflare): una credencial con
  el permiso especial `resenas` y nada más. No es la `VIGILANTE_API_KEY` del
  checkout, que puede crear trámites.
- El script **corta sin escribir** si la respuesta viene mal formada o si la
  lista baja a menos de la mitad (`--forzar` para aceptarlo).
- `/reseñas` redirige a `/resenas/` (`public/_redirects`).
- **Sin `aggregateRating`**: Google no muestra estrellas de reseñas que un
  negocio publica de sí mismo en su sitio, y marcarlas arriesga una acción
  manual.

## Deep links a `/registrar` (contrato con otros proyectos)

`/verificar-marca`, las campañas y proyectos externos prellenan el wizard con
query params. **`marca`, `clase` y `tipo` son repetibles y se aparean por
posición.**

| Param | Formato | Notas |
|---|---|---|
| `marca` | texto, se recorta a 80 chars | Repetible, hasta `MAX_MARCAS` (3). |
| `clase` | enteros 1–45 separados por coma | Repetible. `?clase=9,25` = una marca en dos clases. |
| `tipo` | `denominativa` \| `mixta` \| `figurativa` | Repetible. No distingue mayúsculas. Cualquier otro valor cae en `denominativa`. |
| `tel` | texto, 30 chars | Prellena WhatsApp. |
| `email` | texto, 120 chars | Prellena email. |
| `order` | ref del pedido | Retoma un pedido existente e **ignora todos los demás params**. |

```
/registrar?marca=X&clase=9,25                          una marca (legado)
/registrar?marca=A&clase=2,3&marca=B&clase=4,6         varias
/registrar?marca=A&clase=25&tipo=mixta                 con tipo
/registrar?clase=25&tipo=figurativa                    figurativa (no lleva nombre)
```

Reglas que hay que respetar al cambiar esto:

- **En una figurativa el `marca` que venga se descarta**, pero *avisando*. No
  tiene denominación ante el INPI: la referencia interna la asigna
  `renderMarcasStep1()`, igual que cuando el tipo se elige a mano en el paso 1.
  Lo que no puede volver a pasar es que el descarte sea invisible — el cliente
  se enteraba de que había elegido mal el tipo cuando el trámite ya estaba
  firmado. `pintarPorTipo()` guarda la denominación descartada y muestra el
  aviso con un botón que pasa la marca a mixta conservando el nombre.
- Un `tipo` desconocido cae en `denominativa` en silencio. Es el default seguro:
  es el único que no obliga al cliente a subir una imagen después.
- **El deep link pisa el draft guardado en `localStorage`.** Si el usuario tenía
  un pedido a medias, las marcas del link reemplazan las suyas (y se pierden las
  descripciones que hubiera cargado).

---

## La figurativa con texto (y la única corrección post-pago)

Una marca figurativa **no puede tener ni una letra en la imagen**: si la tiene,
es mixta, y presentarla como figurativa es defectuoso. El formulario no puede
mirar el archivo, y el cliente que se equivoca de tipo llega al paso 5
convencido de que acertó. Se perdió un trámite así (agosto 2026): el logo tenía
el nombre adentro, la carta poder salió con el tipo equivocado y hubo que
reemitirla a mano. (El poder ya no nombra el tipo ni la marca —ver arriba—, así
que ese error no obliga a reemitirlo; sí sigue rompiendo la solicitud ante el
INPI, que es lo que arregla la declaración del paso 5.)

- El paso 5 pide una **declaración obligatoria** en toda figurativa: *"¿Tu imagen
  tiene alguna letra o palabra?"*. Va en positivo y con las dos salidas a la
  vista, no como una casilla en negativo — *"confirmo que NO tiene texto"* se
  tilda de taquito y no frena a nadie.
- Si contesta que **sí**, la marca se convierte en mixta ahí mismo y se le pide
  la denominación. El tipo se elige antes de pagar y ahí queda congelado, pero
  la imagen recién se sube después: mandarlo a rehacer el pedido por algo que
  **no cambia el precio** (los honorarios son por clase, no por tipo) es peor.
- El servidor arma el pedido con el snapshot del pago e **ignora el tipo y el
  nombre que manda el cliente**. La excepción vive en `corregirTipoPostPago()`
  (`src/lib/server/checkout.ts`) y es la única que existe: solo
  figurativa → mixta, solo con `corregidaAMixta: true` y una denominación no
  vacía. Sin eso la corrección se perdería en silencio, que es exactamente el
  bug que vino a arreglar. La corrección también se persiste en
  `orders.payload`, para que un `?order=REF` o un reenvío de emails no
  reconstruya la marca sin corregir.
- **Toda figurativa dispara un aviso en el email al estudio** para que alguien
  mire la imagen antes de presentar. Es la última defensa: la declaración la
  hace quien no conoce la diferencia.

---

## Personas jurídicas: es un titular más, no un checkout aparte

Una marca puede quedar a nombre de una empresa. **El tipo se elige por titular,
en el paso 6**, no por pedido: una marca puede ser de una persona humana y de una
S.R.L. al 50/50, y eso sigue siendo un solo pedido y un solo poder. El precio no
cambia (los honorarios son por clase), así que la elección va después de pagar,
junto con el resto de los datos.

- Una sociedad **no tiene apellido, ni documento, ni género, ni estado civil**.
  `nombre` es la razón social; el resto va vacío. El documento que se pide es el
  de **quien firma por ella** (DNI o pasaporte), y vive en `representante`. Reusar el campo
  `documento` del titular para ese DNI deja el poder diciendo que la S.R.L.
  tiene DNI: es el error más fácil de cometer y el saneador del servidor lo
  descarta explícitamente (`titularesDesdeCompletion`).
- **`cuitMatchesDni()` no corre en una jurídica.** El CUIT de una sociedad no
  deriva de ningún documento. En su lugar se mira el prefijo: 30/33/34 es
  empresa, 20/23/24/27 es persona (`esCuitDeJuridica()`). El dígito verificador
  de un CUIL es perfectamente válido, así que sin ese chequeo un tipo mal
  elegido pasa entero y el poder sale mal.
- **La inscripción registral es del CONTACTO** —estable, la misma en cada
  trámite— y viaja al portal Vigilante en `inscripcion_registro`,
  `inscripcion_numero` e `inscripcion_fecha`. Los tres son opcionales: una
  sociedad extranjera o en formación no los tiene, y lo que falta se omite del
  documento en vez de dejar un hueco.
- **El representante es del ACTO y NO se manda al portal.** Quién firma cambia
  de un poder al siguiente (hoy la presidenta, el año que viene un apoderado) y
  es la misma sociedad: guardarlo en la ficha haría que el segundo poder saliera
  con el firmante del primero. Vive en el pedido y en el PDF. En el portal queda
  como una línea en `notas`, y en el email al estudio como su propia fila.
- **Los campos de persona humana no se mandan en una jurídica.** El portal ahora
  los descarta y avisa con `campos_del_otro_tipo`, pero antes los *guardaba*:
  quedaban invisibles en la ficha (el formulario esconde esas filas para una
  sociedad) y salían en cada consulta que leyera el contacto.
- El **poder previo del firmante** sólo se pide y sólo se imprime si el carácter
  dice que es apoderado (`esApoderado()`, que matchea la raíz `apoderad`). Un
  presidente o un socio gerente son el órgano de la sociedad y sus facultades
  salen del estatuto; citarles un poder afirmaría algo que el documento no sabe.
  El wizard, el saneador del servidor y el template lo descartan los tres.
- **De un cotitular no se sabe el tipo hasta que entra a firmar.** Quien arma el
  pedido sólo carga su email y su porcentaje, así que el selector y los campos
  de empresa están también en `/firmar/<token>`, y `aplicarCorreccion()` toma el
  `tipoPersona` del formulario y no del pedido.

## Titulares del exterior y prioridad del Convenio de París

Desde el 2026-10-07 el checkout toma a un titular que vive fuera de Argentina
(persona o sociedad) y a quien reclama la prioridad de una presentación en otro
país. El pedido lo hizo el proyecto Vigilante a partir de un caso real (FLETEGO,
Uruguay); su API ya acepta las dos cosas (`docs/API_Alta_Externa.md` de allá,
versión 2026-10-07).

**Titular del exterior** — se decide con el selector **"País del domicilio"**,
primero en cada tarjeta del paso 6 y en `/firmar/<token>`:

- **Sin CUIT y sin provincia.** No se piden, no se validan y el saneador del
  servidor los vacía (`titularesDesdeCompletion`). Nunca se inventa un CUIT: es
  lo que deduplica contactos en el portal. Sin él, cada compra del mismo
  extranjero crea un contacto nuevo, y está aceptado así.
- **Pasaporte por defecto.** Al elegir otro país, DNI pasa a Pasaporte (también
  el del firmante de una sociedad). Si un argentino que vive afuera vuelve a
  elegir DNI, se respeta. El número es alfanumérico (`FY283918`).
- La **identificación tributaria de su país** (RUT, EIN) es opcional y vive en
  `idTributaria`, **no en `cuit`**. Va al poder ("identificación tributaria …")
  y al portal en `notas`.
- El poder no imprime "CUIT/CUIL" vacío, cierra el domicilio con el país y sin
  provincia, y omite el código postal si no hay. El domicilio legal en
  Argentina lo constituye el estudio: al cliente no se le pide.
- El firmante de una sociedad ahora tiene **tipo de documento**
  (`representante.tipoDoc`, DNI | Pasaporte). Antes estaba fijo en DNI.
- Al portal va el `pais` del CONTACTO por nombre ("Uruguay"). **La marca va sin
  `pais`**: con uno, queda afuera de todo el seguimiento contra el INPI.

**Prioridad** — una casilla por marca en el paso 5 (post-pago, porque no cambia
el precio y el PDF necesita el `ref`):

- Se cargan **una o más solicitudes de origen** por marca. Casi siempre es una
  con todas las clases, pero hay oficinas donde se presenta una solicitud por
  clase, y cada una tiene su número, su fecha y **su certificado**.
- **Una clase va en una sola solicitud**: acá una clase es un trámite, y en el
  portal un trámite tiene una sola prioridad. Tildar una clase en una solicitud
  la saca de la otra. Una clase que no está en ninguna va sin prioridad.
- Cada solicitud tiene un `id` estable que nombra sus PDF en R2
  (`prioridad/<ref>/marca-<n>-<id>-certificado.pdf`). No se usa el índice
  porque quitar una solicitud correría las demás, y cada una quedaría con el
  certificado de otra.
- Viaja en `completion.marcas[i].prioridades[]` y la sanea
  `sanitizePrioridades()` dentro de `consolidarMarcas()`, que también descarta
  las clases repetidas.
- Al portal va un elemento de `prioridades[]` por solicitud, con sus `clases` y
  su certificado como parte `cert_<marca>_<solicitud>` (y `trad_…`).
- Si pasaron más de 6 meses, avisa pero **no frena**: lo revisa el estudio.
- El certificado y la traducción se suben **al elegirlos** a
  `POST /api/checkout/order/:ref/prioridad?i=&p=<id>&doc=certificado|traduccion`
  (PDF, 4 MB). La key en R2 es determinística (`prioridadKeyFor`) y no se anota
  en el pedido: el alta la busca ahí, igual que el poder.
- **Si el cliente todavía no tiene el certificado, paga igual.** Lo manda
  después por email o WhatsApp y **el estudio lo sube a mano en el portal**
  (decisión del 2026-10-07: había un solo caso; si se repite, se arma una
  página de subida que haga el `PUT /tramites/<id>/prioridad/certificado`). Los
  dos emails lo dicen: el del estudio marca "⚠ FALTA" y el del cliente le pide
  el PDF. El portal pone en rojo la marca que se va a publicar sin prioridad.
- El alta respeta el tope de **8 MB por pedido** de la API. Entran primero el
  poder y los logos; el certificado que no entra se manda **después**, con
  `PUT /tramites/<id>/prioridad/certificado` a cada trámite de sus clases
  (`subirPrioridadesDiferidas`). Qué trámite es de qué clase sale de la
  posición en `tramites[]` de la respuesta del alta, que el portal garantiza:
  las marcas en el orden del pedido y, dentro de cada una, las clases en el
  orden enviado. Si la cantidad no coincide no se sube nada y vuelve la
  advertencia `adjunto_no_enviado`, que dispara el email de alerta para
  subirlo a mano. Cada PUT gasta una de las 60 escrituras por hora de la
  credencial. Un logo que no entra
  también va por esa advertencia. Las advertencias de
  prioridad del portal (`prioridad_fuera_de_plazo`, `certificado_faltante`, …)
  salen por el mismo camino que todas.

Un trámite con titular del exterior o con prioridad **lo presenta el estudio a
mano**: el envío automático de Vigilante todavía no arma esos casos y los
rechaza.

`/carta-poder` (rehacer un poder) sigue siendo sólo para una persona humana en
Argentina: sus query params no leen país ni pasaporte.

## El poder es genérico: no nombra la marca ni las clases

La carta poder autoriza a presentar *"marcas, en las clases de la Clasificación
Internacional de Niza que en cada caso correspondan"*. **No lleva la denominación ni el número de clase**, y no es
un olvido.

El poder se firma antes de presentar. Cualquier ajuste posterior —una clase que
se agrega, una figurativa que resulta mixta, un nombre que se corrige por una
vista— dejaba desmentido un documento ya firmado, y había que reemitirlo y
perseguir de nuevo la firma del cliente (con cotitulares, de todos). Un poder
sin esos datos sigue siendo válido para todo el trámite; la marca y las clases
concretas viven en el pedido, no en el papel.

- El texto está en `src/lib/checkout/cartaPoder.ts`. Los bullets son **fijos**:
  no se genera uno por marca, y no los configura ningún llamador —un poder a la
  carta es un poder que nadie revisó—. Son **siete** y amplias a propósito: el
  poder se firma una vez y acompaña cada presentación durante años, así que lo
  que no esté escrito hoy no se puede agregar después sin volver a perseguir la
  firma de todos. Lo que deliberadamente NO está es **sustituir el poder**:
  habilita a pasarle el mandato a un tercero que el cliente no eligió.
- Lo único que varía es quiénes otorgan: la conjugación y las proporciones del
  cierre. Son **tres** casos, no dos —una sociedad sola no dice "yo autorizo" ni
  "nosotros autorizamos", sino "ACME S.R.L. … autoriza"—. Mientras TODOS los
  otorgantes sean personas humanas el texto es idéntico al de siempre; la
  variante aparece recién cuando hay una empresa en el pedido.
- En una jurídica el pie de firma lleva el nombre y el DNI de **la persona** que
  firma, más un renglón "En representación de …". Una firma con la razón social
  sola es una firma sin nadie que responda por ella.
- `CartaPoderData.marcas` **sigue existiendo pero no se imprime**: los
  llamadores arman con esa misma estructura el nombre del PDF
  (`nombreArchivoPoder()`) y el email al estudio.
- Si alguna vez hay que volver a nombrar la marca en el poder, hay que volver a
  resolver esto: un documento firmado que cita datos que todavía pueden cambiar.

---

## Cotitulares y la cadena de firmas

Una marca puede tener hasta `MAX_TITULARES` (10; eran 3 hasta 2026-10-14) dueños. **Cada uno carga sus
propios datos**: el que arma el pedido completa los suyos y, de los cotitulares,
sólo el **email** y el **porcentaje de titularidad**.

Es a propósito. El DNI del socio, su CUIT, su estado civil y su domicilio no los
sabe quien paga: los ponía de memoria y después había que corregirlos, con el
poder ya firmado. Ahora los carga el propio titular cuando entra a firmar, que
es el único que los sabe.

- Los porcentajes tienen que sumar **exactamente 100**. Admiten dos decimales:
  tres socios en partes iguales no cierran con enteros (33,34 + 33,33 + 33,33).
  Agregar o quitar un titular reparte de nuevo en partes iguales, con el resto
  del redondeo en el primero (`repartirPorcentajes()`).
- **El email de cada titular es obligatorio y no se puede repetir**: es lo único
  que tenemos de un cotitular, y es lo que le lleva su link. Dos titulares con
  el mismo email compartirían el link y el segundo nunca podría firmar.
- **El poder es UNO solo con un pie de firma por titular**, no un poder por
  cabeza. El texto se conjuga en plural y el cierre lista las proporciones. Todo
  eso vive en `src/lib/checkout/cartaPoder.ts`; el PDF pagina solo
  (`cartaPoderPdf.ts`), porque con tres otorgantes ya no entra en una hoja.
- **Un cotitular sin datos no se inventa ni se omite del documento.** El poder
  dice `el cotitular que suscribe al pie (aviso enviado a juan@x.com), cuyos
  datos personales completa al momento de su firma` y el pie va con
  `Datos a completar por el cotitular`. El primero firma viendo exactamente
  eso, y el paso 7 se lo dice arriba del pad de firma. Ver `esPendiente()`.

### La cadena (`src/lib/server/firmas.ts`)

```
PATCH /api/checkout/order/:ref   →  tabla `firmas`: un renglón por titular
   ├─ el que completó: nace ya firmado (viene en completion.firma)
   └─ cada cotitular:  nace pendiente + email con su /firmar/<token>
                          │
/firmar/<token>  ─────────┘  COMPLETA sus datos y firma
   └─ POST /api/firma/<token>  →  guarda los datos y la firma
        ├─ falta alguno  → email al estudio: "Firma N de M" + PDF parcial
        └─ firmó el último → "Carta poder completa" + PDF definitivo,
                             copia a cada titular, y ALTA EN VIGILANTE
```

- **El token es la credencial**, igual que en `/guia/<token>`: no hay login y no
  puede haberlo, porque quien firma puede no haber entrado nunca al sitio. Un
  token abre un renglón de un pedido y deja de aceptar firmas al usarse.
- `firmas(ref, idx)` es UNIQUE: un PATCH reintentado devuelve el token que ya
  existía en vez de regenerarlo y mandar un segundo email.
- **Una firma no se pisa nunca**, ni con la del mismo titular: el PDF que ya
  salió por email quedaría desmentido por la base.
- La **fecha del poder** viaja en `completion.fechaPoder`. Los cotitulares
  firman días después y el documento no puede cambiar de fecha entre firma y
  firma. Sin el campo (pedidos viejos) se reconstruye de `completed_at`.
- **El PDF se arma en el navegador del que firma**, por lo mismo de siempre (el
  plan free de Pages no tiene CPU para pdf-lib). Por eso el GET devuelve las
  firmas ya cargadas: el último firmante es el único que puede generar el
  documento completo. Si su navegador falla, el email avisa que no hay adjunto
  — la firma igual quedó guardada en D1, que es lo único irrecuperable.
- El PDF del último firmante **se archiva en R2 antes del alta**: es el que va
  adjunto al trámite en Vigilante (ver más abajo). Los parciales de la cadena no
  se guardan.
- Lo que en `/firmar/<token>` **NO se toca es el porcentaje ni las marcas**: es
  lo que acordaron entre todos y ya lo firmó el primero. Si un titular vuelve a
  su link con los datos ya cargados puede corregirlos; el cambio se persiste en
  `orders.completion` y se lista campo por campo en el email al estudio, porque
  el poder que firmaron los anteriores decía otra cosa.
- **El alta en Vigilante se difiere hasta la última firma**
  (`src/lib/server/altaPedido.ts`). Hasta ese momento los cotitulares no tienen
  datos, y un contacto sin nombre, sin CUIT y sin domicilio es basura en el
  portal que después hay que limpiar a mano. No se pierde nada esperando: sin el
  poder completo no se presenta nada. Un pedido de un solo titular sigue dando
  el alta en el PATCH, como siempre. El alta manda un `contacto` por titular y
  `titulares: [{contacto, porcentaje}]`; un trámite por clase, como siempre.
- Un pedido de **un solo titular no abre ningún renglón de firma**: funciona
  exactamente como antes, y `completion.titular` (singular) se sigue escribiendo
  con el firmante para no romper a los consumidores viejos del payload.
- `consolidarMarcas()` (en `src/lib/server/checkout.ts`) es la única forma de
  armar las marcas del pedido: la usan el PATCH, el alta y la página de firma.
  Las tres tienen que ver exactamente la misma marca.

---

## Poder acotado (`&poder=acotado`)

Para el cliente que pagó y no quiere firmar el poder genérico: se le manda su
mismo link con un parámetro más. Completa, firma y sigue el flujo de siempre
(emails, R2, alta en el portal); no hay nada que cargar a mano después.

```
https://unamarca.com.ar/registrar?order=UM-20261127-XXXXXX&poder=acotado
```

- **Qué cambia:** nombra las marcas y las clases del pedido, se limita a ellas y
  no incluye la facultad de transferencias. El resto es igual. El texto es fijo
  y vive en `cartaPoder.ts` (`variante: 'acotado'`): no hay texto libre.
- **Queda guardado** en `orders.progreso` apenas se abre el link, y no se pierde
  si vuelve sin el parámetro. Al firmar pasa a `completion.poder`, de donde lo
  leen los cotitulares (`/firmar/<token>`), el email al estudio y las notas del
  contacto en el portal.
- **Sólo sirve antes de firmar**, y sólo con `?order=`. `/carta-poder` sigue
  emitiendo el genérico: no usarla para rehacer un poder acotado.
- Si después cambia una clase, el tipo o el nombre, hay que pedir otra firma.
  Por eso nunca es el default.
- Prueba: `node scripts/test-poder-acotado.mjs`.

---

## `/carta-poder` — rehacer un poder ya firmado

Página privada (`noindex`, fuera del sitemap, no se linkea) para cuando el poder
que firmó el cliente salió con un dato mal: el nombre, el documento, el
domicilio, la fecha. En vez de hacerle repetir el checkout entero, se le manda
un link con **todos los campos prellenados por query params**: ve el documento
corregido, lo firma y lo envía.

Los params `marca`, `clase` y `tipo` **ya no cambian el documento** (el poder es
genérico, ver arriba): identifican el pedido en el email al estudio y en el
nombre del PDF. Un tipo o una clase mal cargados no son motivo para rehacer un
poder.

- El texto sale del mismo `src/lib/checkout/cartaPoder.ts` y el PDF del mismo
  `cartaPoderPdf.ts` que usa el paso 7 del wizard. Los dos caminos no pueden
  divergir, y el PDF que llega es idéntico al del checkout.
- **Es de una PERSONA HUMANA y de UN solo otorgante.** Sus query params no
  contemplan una razón social ni un representante, así que un poder de empresa
  no se rehace desde acá todavía. Cuando haga falta, los campos ya existen en
  `TitularPoder` — lo que falta es leerlos de la URL.
- Un pedido con cotitulares no se rehace desde acá:
  ese poder dice "nosotros autorizamos" y lleva un pie de firma por cabeza, y
  rehacerlo con un titular emitiría un documento distinto del original. Para eso
  está la cadena de firmas (ver arriba).
- **No toca el pedido**: ni D1 (fuera del archivo del poder), ni los emails del
  checkout. Lo que produce es el PDF firmado, que le llega al estudio por
  `POST /api/carta-poder` (Resend → `mike@automaticnation.com`, con el PDF
  adjunto). El cliente se descarga su copia en la pantalla de confirmación.
- **Con `ref`, además reemplaza el poder de los trámites en Vigilante**
  (`PUT /api/ext/v1/tramites/<id>/poder`, uno por trámite, ver
  `src/lib/server/poderPedido.ts`). Sin eso el trámite se quedaba con el poder
  viejo, que es el que se presenta ante el INPI: el email al estudio era un
  archivo muerto. Sin `ref` no escribe nada, como antes.
  - **Sólo pedidos de UN titular.** Si el pedido tiene cotitulares no se toca
    nada y el email lo dice: ese poder lleva un pie de firma por cabeza y uno
    de un solo otorgante sería un documento distinto.
  - El portal avisa con `poder_reemplazado` cuando pisa un poder distinto que ya
    estaba, y con `poder_cambiado_despues_de_ingresar` si el trámite ya se
    presentó (el INPI se quedó con el anterior; cambiarlo acá no lo cambia
    allá). **Las dos van en el mismo email del poder rehecho**, junto con qué
    trámites se tocaron: es una escritura sobre un documento legal y tiene que
    verse, no quedar en un log.
  - Subir dos veces el mismo archivo no cuenta como reemplazo (el portal
    deduplica por hash), así que un reintento no dispara ningún aviso.
- El PDF se genera **en el navegador**, por lo mismo que en el checkout: el plan
  free de Pages no tiene CPU para pdf-lib (error 1102).
- Si el navegador no pudo generar el PDF, el email sale igual con los datos y un
  aviso de que hay que rehacerlo. Perder un poder que la persona ya firmó es
  peor que mandar un aviso.
- El endpoint es abierto (no hay pedido contra el cual autenticar). Lo único que
  lo protege es que la URL no se publica en ningún lado, más un tope de 3 MB en
  el cuerpo. Con `ref` eso alcanza a una escritura en el portal: el ref ya era
  la llave de lectura del pedido entero, así que no es una llave nueva, pero la
  escritura sí — de ahí que todo reemplazo quede contado en el email.

| Param | Notas |
|---|---|
| `nombre`, `apellido` | Se concatenan en el nombre del poder. |
| `doctipo` | `DNI` (default), `Pasaporte`, `Libreta Cívica`, `Libreta de Enrolamiento`. |
| `doc` (alias `dni`, `docnum`) | Número de documento. |
| `cuit` | CUIT/CUIL. |
| `calle`, `numero`, `piso`, `depto` | Domicilio. `piso` y `depto` son opcionales. |
| `cp` (alias `codigopostal`) , `localidad`, `provincia` | `provincia` se matchea sin acentos; `CABA` / `capital federal` caen en `Ciudad Autónoma de Buenos Aires`. |
| `marca`, `clase`, `tipo` | **Repetibles y apareados por posición**, igual que en `/registrar`: hasta `MAX_MARCAS`, `clase` acepta `25,35`. |
| `fecha` | `YYYY-MM-DD`. Sin el param, hoy en Buenos Aires. |
| `email` | Va como `reply_to` del email al estudio. |
| `ref` (alias `order`, `pedido`) | Ref del pedido original: entra en el asunto y en el nombre del PDF. |
| `motivo` | Se muestra arriba de todo, en un banner: por qué se le pide firmar de nuevo. |

**El link se manda por WhatsApp como `/f/<slug>`, nunca crudo.** WhatsApp deja
de subrayar un hipervínculo pasados ~190 caracteres y un `/carta-poder`
prellenado pasa los 400: el cliente toca la parte subrayada, abre la URL cortada
y firma un poder al que le faltan datos (pasó con `oliva-9k3q`, que se cortaba
justo antes de `&provincia`). El slug se agrega en `public/_redirects` con un
sufijo al azar y se puede borrar cuando el poder llega firmado.

```
/carta-poder?nombre=Julio+Leonardo&apellido=Guerrero&doc=23971678
  &cuit=20-23971678-5&calle=Alvarez+Condarco&numero=222&cp=M5504HCN
  &localidad=Godoy+Cruz&provincia=Mendoza
  &marca=Caminantes+de+la+Antigua+Senda&clase=41&tipo=mixta
  &ref=UM-20260818-VB3FV7&motivo=La+anterior+dec%C3%ADa+figurativa
```

---

## Alta automática en el portal Vigilante

Cuando un pedido se completa (el cliente firma y se envía la solicitud), además
de los emails el checkout **da de alta el contacto, la marca y un trámite por
clase** en `vigilante.unamarca.com.ar` vía su API externa v1.

- Cliente: `functions/_lib/vigilante.ts`. Se llama desde el `PATCH
  /api/checkout/order/:ref`, dentro de `waitUntil` (el cliente no espera al
  portal) y después de los emails.
- **La API key vive en el secret `VIGILANTE_API_KEY` de Cloudflare Pages, nunca
  en el repo ni en el navegador.** El wizard no la ve: el alta la hace la Pages
  Function. `VIGILANTE_API_BASE` es un override opcional para apuntar a otro
  entorno.
- `Idempotency-Key: alta-<ref>` — estable por pedido, así un reintento (timeout,
  500, o un PATCH repetido dentro de las 48 h que el portal retiene la clave)
  devuelve los ids del primer intento en vez de duplicar.
- **Un trámite por clase.** Una marca en 2 clases son 2 trámites; no es un
  duplicado.
- De una persona jurídica se manda `tipo: 'Juridica'`, la razón social en
  `nombre` y su inscripción registral; **no** se mandan los campos de persona
  humana ni los datos de quién firma (ver la sección de personas jurídicas).
- **Nunca se manda `acta`.** Nada de lo que sale del checkout se presentó
  todavía: el trámite nace `no_presentado` y el acta la carga el estudio a mano.
- **La carta poder firmada va adjunta, y es UNA sola para el pedido.** El poder
  es genérico (no nombra la marca ni las clases), así que todas las marcas
  referencian la misma parte `poder_0` del multipart y se sube una vez. Sin el
  poder el trámite no se puede presentar por el web service del INPI (lo pide en
  base64 con `idIndice=6`), **y el alta es el único momento del flujo en que el
  archivo existe**: se genera en el navegador de quien firma y hasta ahora vivía
  sólo ahí y en el email.
- Por eso el poder completo **se archiva en R2** (`poderes/<ref>/carta-poder.pdf`,
  `guardarPoderFirmado()` en `src/lib/server/checkout.ts`) apenas llega, y el
  alta lo lee de ahí. Con cotitulares lo archiva la última firma: **un poder
  parcial no se guarda nunca**, porque subido al portal parecería el definitivo.
  Si el bucket no está habilitado, un pedido de un solo titular cae al
  `cartaPdfBase64` que ya quedó guardado en `orders.completion`.
- Si el poder no llegó (el navegador no pudo generarlo), el alta entra igual y el
  portal lo reporta como `poder_faltante`, una advertencia por marca. Se puede
  subsanar después con `PUT /api/ext/v1/tramites/<id>/poder` — **por trámite, no
  por marca**, y reemplaza en vez de acumular. Re-postear `/altas` no sirve: el
  `Idempotency-Key` devuelve los ids del primer intento.
- **`limitaciones` no se manda** (el mapa clase→lista de productos). Lo que el
  cliente escribe en el paso 5 es prosa libre, no la lista en formato INPI, y
  derivarla de ahí achicaría el alcance del registro sin que nadie lo haya
  decidido. El trámite queda con el alcance en `NULL` —"nadie lo dijo todavía",
  que no es lo mismo que "toda la clase"—. **Es un dato que falta, no uno
  opcional**: sin la lista el trámite no se puede presentar por el web service
  (`Observaciones` es obligatorio con `Tipo_Proteccion='S'`, el único válido
  para marcas nuevas). Lo decide el estudio en el portal, no el checkout.
- **Un 201 no significa que los datos estén bien.** El portal casi nunca rechaza:
  lo raro entra igual y viene en `advertencias[]`. Se loguean y disparan un email
  al estudio, porque es el único aviso de que el mapeo se rompió.
- El resultado se guarda en la columna `orders.vigilante` (D1) para poder ver qué
  pedidos quedaron sin cargar.
- El portal ya avisa por email al estudio ante 400, 403 y 500. Nosotros avisamos
  solo lo que él no ve: advertencias de un 201, timeouts de red, y la falta de
  credencial (esto último solo en producción, para no llenar de mails los
  previews).

Si cambian los campos del paso 5 o 6 del wizard, hay que revisar el mapeo en el
PATCH: los campos que la API no conoce entran como advertencia `campos_ignorados`
y **no fallan**, así que un typo se descubre solo leyendo el email de aviso.

---

## Guía DIY (`/guia/<token>`) — producto privado

Guía online del trámite del INPI, con las herramientas de Vigilante embebidas.
**$25.000, se vende SOLO por WhatsApp** a leads que rebotaron por precio: no se
linkea desde ningún lado, va con `noindex` y está fuera del sitemap.

- **El token es la credencial.** No hay login. Un token por compra, revocable.
  La URL se le entrega al cliente ANTES de pagar: hasta que se acredita muestra
  la pantalla de `<Bloqueo>`, sin filtrar ni un paso del contenido.
- El alta la hace el **agente de WhatsApp** (otro proyecto) contra cinco
  endpoints en `src/pages/api/guia/`. Contrato completo en
  `docs/spec_guia_agente.md` — **ese archivo es el que se comparte con el otro
  proyecto**.
- Los pagos de Mercado Pago se acreditan por la rama `GU-` del webhook que ya
  existía. Las transferencias las acredita el agente mirando el comprobante, y
  cada una dispara un mail a Mike para cruzar contra el banco.
- **Todo valor del cliente se muestra como ejemplo, nunca como instrucción**
  ("ej.: 4, 3 o 1", no "poné 4"). Quien presenta la solicitud es él. Ver la nota
  de arriba de `src/lib/guia/cliente.ts`.
- Las herramientas embebidas pegan a proxies en `src/pages/api/` porque las APIs
  de Vigilante rechazan con 403 sin el header `X-Requested-With` y no mandan
  CORS. `astro dev` NO corre las Pages Functions: para probarlas hay que usar
  `npx wrangler pages dev dist`.

### ⚠️ Ya no existe `functions/`

Las Pages Functions se migraron a **rutas de Astro** (`src/pages/api/**`) el
2026-08-17, porque el adaptador de Cloudflare emite `dist/_worker.js` y Pages en
modo avanzado ignora por completo `functions/`. **No volver a crear ese
directorio: no se ejecutaría.**

- Cada ruta lleva `export const prerender = false` y saca los bindings con
  `runtime(locals)` de `src/lib/server/runtime.ts`.
- Las librerías compartidas viven en `src/lib/server/`.
- `security.checkOrigin` está en `false` en `astro.config.mjs`: nuestras rutas
  son APIs JSON llamadas por sistemas externos (webhook de MP, agente de
  WhatsApp) con su propia autenticación. Con la protección activada, un webhook
  sin `Content-Type: application/json` se comía un 403 antes de llegar al código.

---

## ⚠️ SEO is the Top Priority

This site depends on organic search traffic. Every change must preserve:

### 1. Meta tags
- Every page must have a unique `<title>` and `<meta name="description">`
- Both are set via the `title` and `description` props on `<BaseLayout>`
- Blog posts use: `[Post Title] | UnaMarca`

### 2. Canonical URLs
- Set via the `canonicalURL` prop on `<BaseLayout>`
- Must always match the actual public URL of the page
- Blog posts: `https://unamarca.com.ar/blog/[slug]`
- Home: `https://unamarca.com.ar`
- Blog index: `https://unamarca.com.ar/blog`

### 3. Sitemap
- Generated automatically by `@astrojs/sitemap` at build time → `/sitemap-index.xml`
- The `site` option in `astro.config.mjs` must always be set to the correct
  production domain
- `public/robots.txt` references the sitemap — do not remove or change it

### 4. Slug structure
- Original WordPress slugs are preserved exactly in the filenames
- **Never rename a .md file** after it has been indexed — this breaks incoming
  links and rankings
- If a URL must change, set up a redirect (e.g., Netlify `_redirects` or
  Vercel `vercel.json`)

### 5. Structured data (JSON-LD)
- Landing page: `LegalService` + `WebSite` schemas → update when real business
  info (phone, email, address) is available
- Blog posts: `Article` schema — auto-generated from frontmatter

### 6. Página 404

`src/pages/404.astro` existe para que una URL inexistente devuelva **404 y no
200**. Hasta el 2026-10-02 no estaba, y Cloudflare servía la home con un 200 en
cualquier ruta: Google las consolidaba por el canonical (las marcaba "Página
alternativa con etiqueta canónica adecuada"), así que no indexó duplicados, pero
gastaba rastreo y mentía el estado. Se habían colado en GSC URLs como
`/tag/workflow` y tres slugs mal escritos, todas con impresiones.

- Va con `noindex`: es la misma página en infinitas URLs.
- El canonical se autorreferencia, que es el default de `BaseLayout`. **No
  ponerle el de la home**: esa URL no es la home.
- Se verifica con `npx wrangler pages dev dist` y `curl -o /dev/null -w '%{http_code}'`
  contra una ruta inventada. `astro dev` no reproduce el ruteo de Pages.

### 7. Open Graph / Twitter Card
- Set via `BaseLayout.astro` using page props
- Add a real `og:image` at `/public/og-default.png` (1200×630px recommended)
  before going live

---

## Pending Before Launch

- [ ] Fill in all `[FILL_IN]` placeholders in `src/pages/index.astro`
- [ ] Update `title` and `description` in `BaseLayout.astro` defaults if needed
- [ ] Update JSON-LD in `index.astro` with real phone, email, address, priceRange
- [ ] Add a real `og:image` → `public/og-default.png` (1200×630px)
- [ ] Replace `public/favicon.svg` with the actual brand favicon
- [ ] Update footer links / add Privacy Policy / Terms if required
- [x] Set up redirects from WordPress `/<slug>` → `/blog/<slug>` (done via `public/_redirects`)

---

## Alta de vigilancia paga (`/vigilar`)

Página para quien contrata la vigilancia de marcas sin registrar con nosotros
(a quien registra le va incluida: por eso es `noindex`, está fuera del sitemap y
**no se enlaza desde ningún lado**; el link se manda por WhatsApp).

- `src/pages/vigilar.astro` → `POST /api/vigilar` guarda el alta en D1
  (`vigilancia_altas`, estado `pendiente`), avisa al estudio y devuelve el link
  del plan de Mercado Pago; la página redirige ahí.
- El cobro es un **plan de suscripción creado a mano en el panel de MP**. Su
  link va en el secret `VIGILANCIA_PLAN_URL` y su URL de retorno tiene que ser
  `https://unamarca.com.ar/vigilar/`. Sin el secret, el alta se guarda igual y
  la página dice que el link de pago llega por WhatsApp.
- A la vuelta, MP agrega `?preapproval_id=…` y la página llama a
  `POST /api/vigilar/confirmar` con el token del alta (localStorage). El
  servidor le pregunta a MP si la suscripción está `authorized` y es de ese
  plan; recién ahí pasa a `suscripto`, avisa al estudio y le confirma al cliente
  por email. Quien paga desde otro dispositivo queda `pendiente`: se cruza a
  mano contra el panel de MP.
- No escribe en el portal Vigilante: las marcas las carga el estudio.
- El precio que se muestra (`VIGILAR_PRECIO` en `src/lib/vigilar.ts`) y el del
  plan de MP se cambian juntos.

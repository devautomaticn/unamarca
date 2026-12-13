# UnaMarca — SEO Plan

> Reference this file every time you work on SEO for UnaMarca.
> Update it as posts are published, rankings change, or strategy evolves.

---

## Context

- **Site:** `https://unamarca.com.ar`
- **Business:** Trademark registration service in Argentina (via INPI)
- **SEO goal:** Organic traffic from entrepreneurs and businesses looking to register or protect a brand
- **Top competitors:** `marcasregistro.com.ar`, `registratumarca.com.ar`, `idenbiz.com`, `abogadospymes.com.ar`
- **Unbeatable competition:** `argentina.gob.ar` and `portaltramites.inpi.gob.ar` dominate positions 1–4 on all main keywords — do not target head-on

---

## DataForSEO Access

Used for keyword research, SERP analysis, and competitor research before writing each post.

- **Login:** `dev@automaticnation.com`
- **Password:** `e9a3a819c09f4195`
- **API base URL:** `https://api.dataforseo.com/v3/`
- **Location code for Argentina:** `2032`
- **Language code:** `es`

**Endpoints used:**
- `dataforseo_labs/google/keyword_ideas/live` — keyword ideas from seed keywords
- `dataforseo_labs/google/related_keywords/live` — related keywords for a seed
- `serp/google/organic/live/advanced` — check who ranks for a keyword

---

## Strategic Pillars

1. **Target the government gap** — Government sites explain bureaucracy. UnaMarca sells simplicity. Every post frames the service as the easier path, with a clear CTA.
2. **Win informational keywords first** — Build authority with how-to and explainer content before competing on commercial keywords.
3. **Internal linking** — Every post links to at least 2 others. All posts audited and updated April 2026.
4. **Be the primary source on INPI changes** — Publish accurate, timely updates on INPI regulations. This is how authority and backlinks build naturally in this niche.
5. **JSON-LD business info** — Fill in real phone, email, address in `index.astro` to unlock rich results in Google.

---

## Backlink Strategy

Can't manufacture links easily — buying links is risky. Focus on:

1. **HARO / journalist requests** — Respond to journalists writing about emprendedorismo or legal topics in Argentina. One link from iProfesional or La Nación is worth more than 50 directory links.
2. **Reddit Argentina / emprendedor forums** — `r/AskArgentina` ranks for relevant keywords. Be genuinely helpful in trademark threads with natural references to the site.
3. **Guest posts on adjacent blogs** — Tienda Nube, MercadoLibre seller communities, marketing blogs for emprendedores. Offer content like "cómo proteger tu marca si vendés en Tienda Nube".
4. **Be the INPI change tracker** — When journalists cover INPI regulation changes, they need sources. UnaMarca covered UMAPI and Res. 583/25 early — keep doing this.

---

## Article Writing Workflow

Follow this process for every new blog post:

### Step 1 — Keyword research with DataForSEO
Before writing, query DataForSEO to validate:
- Search volume and keyword difficulty for the target keyword
- Related keywords worth including naturally
- Who currently ranks in the SERP (to find the content gap)

```bash
# Keyword ideas
curl -s --user "dev@automaticnation.com:e9a3a819c09f4195" \
  -X POST "https://api.dataforseo.com/v3/dataforseo_labs/google/keyword_ideas/live" \
  -H "Content-Type: application/json" \
  -d '[{"keywords": ["your seed keyword"], "language_code": "es", "location_code": 2032, "limit": 30}]'

# SERP check
curl -s --user "dev@automaticnation.com:e9a3a819c09f4195" \
  -X POST "https://api.dataforseo.com/v3/serp/google/organic/live/advanced" \
  -H "Content-Type: application/json" \
  -d '[{"keyword": "your keyword", "language_code": "es", "location_code": 2032, "depth": 10}]'
```

### Step 2 — Write the draft
Follow the rules in **Rules for New Blog Posts** below.

### Step 3 — Review through three lenses (iterate as needed)

**Lens 1 — Legibility**
- Is the intro hook strong? Does it put the reader in a scenario they recognize?
- Are H2s scannable and informative?
- Is the closing paragraph a real bridge to the CTA, not just a repeat of what was said?
- Are there any awkward or passive phrases that can be tightened?

**Lens 2 — SEO**
- Primary keyword in: title, meta description, first paragraph, at least one H2
- Meta description 150–160 chars
- At least 3 internal links to other posts
- Does the content fill a gap that current SERP results don't?
- Are there related keywords (from DataForSEO) that can be included naturally?

**Lens 3 — Accuracy**
- Are all legal claims correct under Argentine law (Ley 22.362, INPI resolutions)?
- Are all INPI process details current (especially post Resolución 583/25, March 2026)?
- Are cost figures current (UMAPI system, effective April 1 2026: 100 UMAPIS ≈ $36.000 ARS, updated monthly)?
- If citing timelines: new process is ~2 months without oppositions
- Cross-check any factual claims against official sources (boletinoficial.gob.ar, argentina.gob.ar/inpi) when in doubt

### Step 4 — Deploy
```bash
git add src/content/blog/[slug].md
git commit -m "Add blog post: [title]"
git push
```
Cloudflare auto-deploys in ~1 minute.

### Step 5 — Update this file
Mark the post as ✅ Published in the Content Roadmap table.

---

## Keyword Targets

| Keyword | Monthly Volume | KD | Competition | Notes |
|---|---|---|---|---|
| registrar una marca en argentina | 2,900 | 10 | MEDIUM | Biggest opportunity — very low KD |
| registro de marcas argentina | 3,600 | 22 | MEDIUM | Core commercial keyword |
| registrar marca argentina | 2,900 | 14 | MEDIUM | Core commercial keyword |
| inpi registrar marca | 1,600 | 22 | MEDIUM | High intent |
| inpi consulta de marcas | 1,600 | 39 | LOW | Informational |
| como patentar una marca | 720 | 17 | HIGH | People confuse patentar/registrar — dedicated post published April 2026 |
| consulta de marcas inpi | 210 | 29 | MEDIUM | Informational |
| buscador de marcas registradas | 170 | 48 | MEDIUM | Informational |
| cuanto sale registrar una marca en inpi | 110 | 2 | MEDIUM | Very low KD — existing post covers this |

*Data source: DataForSEO, April 2026. Location: Argentina (2032). Language: Spanish.*

### Page-level keyword assignments (July 2026)

To avoid cannibalization, each commercial page owns one keyword cluster:

| Page | Target cluster | Volume | KD | Notes |
|---|---|---|---|---|
| `/` (home) | registro de marcas argentina / registrar marca argentina | 3,600 / 2,900 | 22 / 14 | Commercial |
| `/registrar` | registrar mi marca (en argentina) / registrar marca online | 140 + 110 / 10 | 1 | Transactional. FAQ answers stay short and link to the canonical blog post of each topic (costos, plazos, clases, disponibilidad) so posts keep owning their informational keywords |
| `/verificar-marca` | como saber si una marca esta registrada (tool intent) | — | — | Complements the blog post, links both ways |

*July 2026 SERP check ("registrar mi marca"): gov sites hold 1–3, then Instagram, idenbiz, iProfesional, registratumarca. UnaMarca absent from top 10 — the page previously had almost no indexable text. FAQPage JSON-LD + FAQ section added July 2026 targeting the People Also Ask questions.*

---

### Revisión de diciembre 2026 (después del core update de noviembre)

Search Console, ventanas de 28 días: 729 clics (18/9 al 15/10), 598 (16/10 al
12/11), 462 (13/11 al 10/12), con impresiones casi planas. El 26/11 la posición
media pasó de ~6 a ~8,5 en todo el sitio. El core update de Google corrió del
10 al 24/11; en este repo no se desplegó nada de SEO el 25 ni el 26/11 (sólo
checkout y reseñas), así que no fue un cambio propio.

Qué se miró y qué se decidió:

- **Cluster del buscador: no se toca.** El title de `/verificar-marca` sostiene
  su ranking (ver el revert del 18/9: cambiarlo costó 61 % de impresiones) y el
  post ya está en el ángulo «leer el resultado». Desde el 26/11 Google prefiere
  el post para «buscador de marcas inpi» (la herramienta pasó de 78 a 14
  impresiones en esa query). Son consultas navegacionales al INPI con CTR ~0:
  no vale arriesgar la página de más tráfico antes del core update de diciembre.
- **`como-patentar`: no se toca.** La reescritura del 18/10 logró que se indexe
  (0 impresiones antes, ~20 por día después). La «posición 23 a 28» de
  diciembre es porque empezó a aparecer, lejos, para «como patentar un
  producto / una idea»; no perdió nada que tuviera.
- **Cluster «cómo registrar una marca»: sigue sin consolidar.** `paso-a-paso`
  está en posición 28 a 43 para su propia query mientras `cuanto-sale` rankea 4.
  Se terminó el trabajo del 3/9: `marca-y-logo` todavía repetía en el cuerpo los
  pasos, el plazo y el costo; ahora habla sólo de nombre y logo (title a
  «Cómo registrar un logo y un nombre», que es como lo buscan: «registrar
  logo», «como registrar un logo y nombre»). `paso-a-paso` suma resumen, precio
  con tokens, FAQ con schema, la sección «por tu cuenta o con un agente» y
  enlaces a `/registrar/` y `/aranceles-inpi/` (antes mandaba el arancel a
  argentina.gob.ar).
- **Home y `/registrar`** casi no tienen impresiones en las queries comerciales
  («registrar marca»: 1 en 90 días). Eso no se arregla con on-page: es
  autoridad (marca, menciones, enlaces). Ver «Backlink Strategy».

Medir a partir del 2027-01-12 contra el 26/11 al 10/12, y no antes de que
termine el core update de diciembre.

Las credenciales de DataForSEO de este archivo devuelven 40100 (no autorizado)
desde al menos el 2026-12-12.

---

## Published Blog Posts

| Status | Slug | Target Keyword | Volume | Notes |
|---|---|---|---|---|
| ✅ Published | `cuanto-sale-registrar-una-marca` | cuanto sale registrar una marca en inpi | 110 | Updated April 2026 with UMAPI system |
| ✅ Published | `inpi-buscador-de-marcas-guia-para-registrar-tu-marca-en-argentina` | inpi marcas / inpi consulta de marcas | 1,600–5,400 | High value |
| ✅ Published | `clases-de-marcas-guia-para-registrar-tu-marca-en-argentina` | clases de marcas inpi | Low | Covers niche well |
| ✅ Published | `como-saber-si-una-marca-esta-registrada-facilmente` | como saber si una marca esta registrada | Moderate | Good informational |
| ✅ Published | `como-registrar-marca-y-logo-en-argentina` | registrar logo / como registrar un logo y nombre | Low | Reenfocado 3/9 y 12/12/2026: sólo nombre vs logo |
| ✅ Published | `que-nombre-le-puedo-dar-a-mi-emprendimiento` | que nombre poner a mi emprendimiento | Low | Top-of-funnel |
| ✅ Published | `como-registrar-una-marca-en-argentina-paso-a-paso` | registrar una marca en argentina | 2,900 | KD 10 — biggest opportunity |
| ✅ Published | `cuanto-tarda-registro-marca-argentina` | cuanto tarda registro marca argentina | Low | Covers Resolución 583/25 timeline |
| ✅ Published | `que-pasa-si-alguien-usa-mi-marca-sin-registrar` | que pasa si alguien usa mi marca | Low | High conversion intent |

---

## Content Roadmap

| Status | Post Title | Slug | Target Keyword | Volume | KD | Target Date |
|---|---|---|---|---|---|---|
| ✅ Published | Nombre comercial vs marca registrada: ¿cuál necesito? | `nombre-comercial-vs-marca-registrada-argentina` | nombre comercial argentina | Low | Low | April 2026 |
| ✅ Published | Cómo renovar una marca registrada en Argentina | `como-renovar-marca-registrada-argentina` | como renovar marca registrada | Low | Low | April 2026 |
| ✅ Published | Registro de marca para e-commerce en Argentina | `registro-marca-ecommerce-argentina` | registro marca ecommerce argentina | Low | Low | April 2026 |
| ✅ Published | Cómo patentar una marca en Argentina | `como-patentar-una-marca-en-argentina` | como patentar una marca | 720 | 17 | April 2026 |
| ✅ Published | Boletín de Marcas del INPI: qué es y cómo vigilar tu marca | `boletin-de-marcas-inpi` | boletin de marcas inpi | 140 | 19 | April 2026 |
| ✅ Published | Cómo registrar un nombre comercial en Argentina | `como-registrar-nombre-comercial-argentina` | como registrar un nombre comercial | 110 | Low | April 2026 |
| ✅ Published | Cómo registrar tu nombre artístico en Argentina: INPI o DNDA, cuál te conviene | `registro-nombre-artistico-argentina` | registro nombre artistico argentina | Low (<10) | Low | May 2026 |

---

## Technical SEO Checklist

- [x] Sitemap at `/sitemap-index.xml` — auto-generated by `@astrojs/sitemap`
- [x] `robots.txt` pointing to sitemap
- [x] Canonical URLs on all pages
- [x] 301 redirects from old WordPress URLs → `/blog/[slug]`
- [x] JSON-LD structured data on landing page and blog posts
- [x] Sitemap submitted to Google Search Console — 10 URLs discovered (April 2026)
- [x] Old WordPress sitemap (`sitemap_index.xml`) removed from Search Console
- [x] Internal links audited and added across all posts (April 2026)
- [ ] Fill in real business info in JSON-LD (phone, email, address, priceRange)
- [ ] Add `og:image` → `public/og-default.png` (1200×630px)
- [ ] Re-verify ownership in Google Search Console post-migration
- [ ] Request indexing on key pages via Search Console URL inspection tool

---

## Rules for New Blog Posts

1. Filename = URL slug — **never rename after publishing**
2. Slugs: lowercase, hyphens only, no accents, no trailing slashes
3. Every post needs unique `title`, `description` (150–160 chars), `pubDate`, `tags`
4. End every post with a WhatsApp CTA linking to the contact number
5. Link to at least 3 other existing blog posts internally
6. Target one primary keyword per post — use it in the title, first paragraph, and at least one H2
7. Write in Argentine Spanish — use "vos" forms (podés, tenés, hacés), not "tú"
8. Tone: direct, practical, no legal jargon — frame UnaMarca as the simpler path
9. Always check accuracy against current INPI rules before publishing (see Lens 3 above)

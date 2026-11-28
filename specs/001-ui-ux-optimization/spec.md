# Feature Specification: UI/UX Optimization & Visual Scalability

**Feature Branch**: `001-ui-ux-optimization`

**Created**: 2026-11-26

**Status**: Draft

**Input**: User description: "Vistoria geral e refactor de UI/UX do ORBIT: inconsistências, amadorismo, responsividade, cores/contraste, enquadramento e qualidade de imagens, normas de mercado. Queixa explícita: imagens mostradas sem qualidade e pequenas, não impressionam."

**Context**: This supersedes and formalizes the "UI/UX review e responsividade" pendency already logged in `docs/orbit-plan.md` Fase 7 and `docs/orbit-context.md` SESSION-011 (2026-09-06), which flagged — without detail — that desktop layout felt unfinished and mobile felt forced. This spec replaces that vague note with a verified, pixel-level audit performed live against the running app (`ng serve` + Worker BFF) on 2026-11-26/27, across desktop (1440px), tablet (820px) and mobile (390px) viewports, plus computed-style/contrast measurements and a live upstream-data bug caught in the process.

---

## Audit method & evidence

Live app audited in-browser (Playwright), not static code reading alone:

- Routes covered: `/astronomy` (+ a fixed historical date), `/near-earth-objects`, `/search`, `/about`.
- Viewports: 390×844 (mobile), 820×1180 (tablet), 1440×900 (desktop).
- Checked: full-page screenshots, console errors, computed color contrast (WCAG formula) on representative text, real DOM values (image `src`/natural dimensions, title bindings).
- One live incident occurred mid-audit and is treated as evidence, not noise: `api.nasa.gov/planetary/apod` is currently (as of 2026-11-26) returning a degraded payload for **every** date requested — title `"NASA Science"`, `url`/`hdurl` both pointing at a 121×102px site logo (`nasa-logo@2x.png`), while `explanation` still contains real article text with NASA's own unstripped boilerplate appended (`...looking back at you?Tomorrow's picture: what's next?` + trailing tabs). Confirmed upstream (not an ORBIT/BFF bug) by querying `api.nasa.gov` directly with the real key, bypassing the Worker entirely — same broken response. This is the same class of risk already named in `orbit-plan.md` §45 ("Dependência de APIs externas") and `REV-011` (Mars outage) — but it exposed a gap this spec exists to close: **ORBIT currently has zero defensive rendering against a 200 OK response that is not usable content.**

---

## Clarifications

### Session 2026-11-27

- Q: Que breakpoints exactos (px) devem definir mobile/tablet/desktop para o grid e layout largo? → A: trio standard — mobile <768px, tablet 768–1199px, desktop ≥1200px (recomendação aceite automaticamente por ausência de resposta do utilizador após 60s; confirmar ou corrigir quando disponível). **Substituído em `/speckit-plan` (research.md §1):** o projecto já tinha tokens `$breakpoint-sm/md/lg` (640/1024/1280px) nunca usados — adoptados esses em vez de inventar 768/1200 novos. Ver `FR-001`/`FR-002` para os valores finais.
- Q: Como deve o sistema decidir que uma imagem recebida é "baixa qualidade/degradada" (FR-004)? → A: resolução mínima absoluta — `naturalWidth`/`naturalHeight` abaixo de um mínimo fixo (ex.: 600×600px) marca como degradada. Simples, sem dependências novas, fácil de testar.
- Q: O refactor deve ter orçamento de performance explícito (LCP/CLS), ou isso fica só para a Fase 7? → A: sim, orçamento explícito nesta spec — consistente com "performance é requisito arquitectural" já decidido; não esperar pela Fase 7 para não piorar o que já existe.
- Q: Quando a imagem falha o teste de qualidade (FR-004), o que o utilizador deve ver exactamente? → A: nunca um aviso de erro directo. Mostrar, em vez disso, uma imagem de um conjunto curado próprio do ORBIT (alta resolução, escolhida aleatoriamente), desviando o foco do problema sem ocultar a verdade — precisa de uma indicação honesta (não literalmente "erro"), nunca apresentada como se fosse a foto real dessa data, consistente com o princípio "nunca fabricar informação científica" (`orbit-context.md` §9).
- Q: Que regra concreta define a escala "hero/cinematic" da imagem da Astronomy em desktop? → A: altura mínima como percentagem da altura do viewport (~60–70% da altura visível em desktop), largura acompanha o container alargado da User Story 1.

### Session 2026-11-27 (continuação)

- Q: O `Fallback Imagery Set` (FR-012) deve cobrir só o caso "200 OK mas qualidade degradada" (FR-004), ou também falha total de comunicação com a API (sem resposta, timeout, 5xx — já coberto hoje pelo `ErrorState`/`BR-098`)? → A: **alargado** — cobre também falha total de comunicação, não só imagem degradada. Confirmado explicitamente pelo utilizador: "às vezes há casos em que não se consegue renderizar nada pois há problemas com a comunicação com a API" — mesmo mecanismo de fallback deve aplicar-se.
- Q: Nesse caso de falha total, o fallback substitui por completo o `ErrorState` actual (sem retry/aviso visível), ou coexiste com uma indicação honesta e discreta de que algo falhou? → A: coexiste, discreto (recomendação aceite automaticamente por ausência de resposta do utilizador após 60s; confirmar ou corrigir quando disponível) — nunca esconder que algo correu mal, mas sem "bater de frente" com o utilizador; retry continua disponível, só deixa de ser o elemento visual dominante.
- Q: De onde vêm as imagens do `Fallback Imagery Set` — ficheiros próprios self-hosted (como as fontes IBM Plex) ou um serviço/bucket externo dedicado? → A: self-hosted, empacotado na app (recomendação aceite automaticamente por ausência de resposta do utilizador após 60s; confirmar ou corrigir quando disponível) — consistente com `plan.md` §23.1 (fontes auto-hospedadas); um serviço externo dedicado introduziria uma nova dependência que podia falhar pela mesma razão que estamos a proteger (disponibilidade), e assets estáticos servidos pelo CDN da própria app (Vercel) já escalam de graça, sem esse trade-off.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Desktop viewport is used proportionally to its size (Priority: P1)

A visitor opens ORBIT on a laptop/desktop (≥1280px). Today, every page (`/astronomy`, `/about`, `/search`) renders its content in a narrow fixed-width column (~900px on a 1440px viewport on Astronomy/About; ~620px on Search), leaving 35–55% of the viewport as empty black space on both sides. `/near-earth-objects` is worse: it never adopts a grid at any width — confirmed identical single-column card stacking at 390px, 820px and 1440px, with cards simply stretching wider (and uglier: at 820px a card becomes a very wide, very short bar of label/value pairs, reading like a spreadsheet row, not a card). The product's own stated identity (`orbit-analise.md`: dark + luminous + cinematic, "a janela para o universo") is undermined by this: a window that only uses half the frame does not read as a window.

**Why this priority**: this is the most visible, most universally-applicable flaw — it affects every page, is the most likely thing a reviewer/recruiter/visitor notices in the first second, and is the direct cause of the "doesn't impress" feedback for anything shown inside that wasted space (including images).

**Independent Test**: open each of the four routes at 1280px and 1440px widths; content region width as a percentage of viewport width should increase (not stay fixed) past a defined breakpoint, and `/near-earth-objects` must present a multi-column grid at tablet and desktop widths instead of a single stretched column.

**Acceptance Scenarios**:

1. **Given** a 1440px-wide viewport, **When** the visitor opens `/near-earth-objects`, **Then** NEO cards are arranged in a responsive grid (≥3 columns) sized to a sensible card max-width, not stretched full-bleed single-column rows.
2. **Given** a 1440px-wide viewport, **When** the visitor opens `/astronomy` or `/about`, **Then** the content region uses a wider, viewport-proportional max-width (not the current fixed narrow column), while keeping body text at a readable measure (preserve the existing 65–72ch rule for paragraph text specifically, per `BR-0xx`/`plan.md` §23 — widen the *frame*, not the *paragraph line length*).
3. **Given** any of the four routes, **When** measured between 390px and 1440px, **Then** the tablet breakpoint (640–1023px, see `FR-001`) visibly changes the layout structure (not just stretches existing elements).

---

### User Story 2 - Images read as high-quality and intentional, never as broken or stretched (Priority: P1)

User's own words: *"as imagens são mostradas sem qualidade e bem pequenas muitas vezes... não impressiona."* Two independent causes were verified:

(a) **Architectural**: even with a legitimate high-res photo (verified against a historical screenshot with a real nebula image), the Astronomy hero image is boxed into a roughly square, viewport-independent container with generous surrounding black padding — it never goes full-bleed/hero-sized even on a large desktop screen, so a visually enormous subject (a galaxy) is presented smaller than it needs to be.

(b) **Resilience gap**: when upstream serves a degraded asset (see live incident above — real natural size 121×102px, stretched into a ~900×900 box), ORBIT renders it with full "success" presentation — no quality/dimension check, no distinction from a real APOD image, no fallback messaging. The user sees a blurry, pixelated, wrongly-titled result and has no way to know it isn't ORBIT's own low-quality handling of a *good* image — from the outside, "NASA's API glitched" and "ORBIT doesn't handle images well" look identical. This gap must be closed regardless of whose fault today's specific incident is.

**Why this priority**: directly named by the user as the top concern; also the feature most central to the product's reason for existing (space imagery *is* the product).

**Independent Test**: (a) load a date with a known real photo at 1440px and measure rendered image area as a percentage of viewport — should be hero-scaled, not boxed small; (b) serve a mocked low-resolution/placeholder-like response to the Astronomy page and confirm the UI substitutes a Fallback Imagery Set image with disclosure caption, instead of presenting the broken asset or an error-worded state.

**Acceptance Scenarios**:

1. **Given** a real high-resolution APOD image, **When** viewed at desktop width, **Then** the image is presented at a hero/cinematic scale — minimum 70% of viewport height on desktop widths (≥1024px, see `FR-001`), width following the widened content container from User Story 1 — not a small fixed square, using `hdurl` when available (per existing `BR-041`–`044`).
2. **Given** an API response whose image natural resolution is below 600×600px, **When** the page renders, **Then** the broken/low-res asset is never shown — the UI instead displays one image, chosen at random, from ORBIT's own curated high-resolution fallback set, paired with a small, honest, non-alarming disclosure (e.g. "Imagem do arquivo ORBIT — visual original indisponível para esta data"), never presented as if it were the real photo for the requested date, and never worded as an error/failure.
3. **Given** the `explanation` text contains NASA's trailing boilerplate (e.g. "Tomorrow's picture: what's next?", stray tabs/whitespace), **When** rendered, **Then** that boilerplate is stripped/separated and never glued onto the real sentence with no space.
4. **Given** the provider request fails entirely (network error, timeout, 5xx/429/503), **When** the page renders, **Then** the UI shows a Fallback Imagery Set image as the dominant visual, with a small, honest, non-alarming indication that something failed and a retry affordance — never a full-page blunt error screen, and never silently hiding that a failure occurred.

---

### User Story 3 - Mobile header and in-page navigation never visually break (Priority: P2)

At 390px width: the language switcher (PT/EN) wraps to its own separate line below the main nav with no alignment to anything, reading as bolted-on rather than designed. The primary nav scrolls horizontally with a visible scrollbar overlapping content and **no visible affordance that more items exist** — "Sobre" is fully clipped off-screen with nothing hinting it's reachable by scrolling. On `/near-earth-objects`, the week-range label ("26 nov. – 2 dez. 2026") wraps into four stacked short lines inside a container too narrow for it, visually colliding with the prev/next links beside it.

**Why this priority**: mobile-first was an explicit, named decision (`BR-092`) — these are direct violations of that decision's intent, and "Sobre" being unreachable is a functional navigation defect, not just cosmetic.

**Independent Test**: at 390px, every nav item must be reachable without relying on an undiscoverable scroll gesture; the week-range label must never wrap past two lines nor visually collide with adjacent controls.

**Acceptance Scenarios**:

1. **Given** a 390px viewport, **When** the header renders, **Then** the language switcher is integrated into the same visual row/group as navigation (not an orphaned second line).
2. **Given** a 390px viewport, **When** the nav overflows horizontally, **Then** there is a visible affordance (gradient fade, arrow, or equivalent) indicating more items exist, and/or nav items are reorganized so "Sobre" does not require undiscoverable scrolling.
3. **Given** a 390px viewport, **When** the NEO week navigator renders, **Then** the date range label fits without wrapping into more than two lines and without overlapping the prev/next controls.

---

### User Story 4 - Text and UI meet accessible contrast and locale consistency (Priority: P3)

Measured: muted label text (e.g. `DISTÂNCIA`, `VELOCIDADE` in NEO cards) renders at `rgb(107,114,132)` on `rgb(5,7,12)` background — a **4.19:1** contrast ratio, below the WCAG AA minimum of 4.5:1 for normal-size text. Separately, the Search page's native date `<input type="date">` renders in `MM/DD/YYYY` (US) format while the rest of the app consistently uses PT date formatting (`26 novembro 2026`, per the fixed `LOCALE_ID: 'pt'` decision) — a visible locale inconsistency on the one page that most exposes the browser's native control.

**Why this priority**: real, measured accessibility failure (not a hunch) plus a concrete decided-but-violated convention (`LOCALE_ID` fixed to `'pt'`, `orbit-context.md` SESSION-010).

**Independent Test**: automated contrast check (e.g. axe-core or equivalent) over all text/background pairs currently in use must report zero AA failures on body/label text; date input must present/accept dates in a PT-consistent format or be replaced by a custom control that does.

**Acceptance Scenarios**:

1. **Given** the current design tokens, **When** muted/secondary text color is audited, **Then** every text/background pair used for body or label text meets ≥4.5:1 contrast (large display/decorative text may use the existing 3:1 threshold where genuinely large).
2. **Given** the Search page, **When** the date field is focused or displays a value, **Then** the date format shown is consistent with the rest of the app's PT locale, not the browser-default US format.

---

### Edge Cases

- What happens when the upstream image is reachable (200 OK) but is not a photograph at all (a logo, an SVG icon, a text banner)? → covered by User Story 2's minimum-resolution/sanity check (FR-004); substituted by a Fallback Imagery Set image with disclosure caption (FR-012), never a silent stretch and never a blunt error banner.
- What happens if the Fallback Imagery Set itself needs updating or expanding later (new curated images)? → out of scope for this spec's acceptance criteria; the set only needs to exist and be wired in, not be exhaustive or themed per date.
- What happens when the provider request fails entirely (not just a degraded image — network error, timeout, 5xx/429/503)? → same Fallback Imagery Set mechanism applies (FR-012/FR-013): fallback image becomes the dominant visual, existing `ErrorState`/retry (`BR-098`) stays available but demoted to a small, honest, non-dominant indicator — never fully hidden, never visually dominant over the fallback image.
- What happens when a NEO week has zero objects, or the hazard badges never appear in a card? → existing `EmptyState`/`HazardBadge` components already handle absence; this spec does not require re-litigating that, only the grid/sizing around it (User Story 1).
- What happens on ultra-wide monitors (>1920px)? → out of scope for this spec's acceptance criteria (not verified during this audit); the chosen max-width strategy should not actively break at that size, but is not required to be optimized for it yet.
- What happens if NASA's upstream data recovers mid-session (the current global degradation is transient)? → the defensive check in User Story 2 must apply symmetrically in both directions: it should stop flagging images as degraded the moment real high-res data returns, with no manual reset needed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST render page content using a layout strategy where the content region's effective width scales with viewport width past defined breakpoints — **mobile <640px, tablet 640–1023px, desktop ≥1024px**, using the project's existing (previously unused) `$breakpoint-sm/md/lg` tokens in `src/styles/_tokens.scss`, not new values (superseded during `/speckit-plan` research — see `research.md` §1; this supersedes the 768px/1200px figures first proposed during Clarifications) — instead of a single fixed max-width applied uniformly from mobile to desktop. This applies to **every page** that currently has a narrow fixed column, including `/about` and `/search`, where the actual constraint is each page's own wrapper-level `max-width` (`.orbit-about`, `.orbit-search`), not just the shared `Container` component — widening `Container` alone does not satisfy this requirement on those two pages (see `research.md` §3 addendum).
- **FR-002**: The `/near-earth-objects` page MUST present a multi-column responsive grid at tablet (≥2 columns, 640–1023px) and desktop (≥3 columns, ≥1024px) widths; the single-column stacked layout MUST be scoped to mobile widths (<640px) only. This includes widening that page's own `Container` to `size="wide"`, not just adding a grid class inside the existing default-width container.
- **FR-003**: The Astronomy hero image MUST scale to a cinematic/hero presentation at desktop widths (≥1024px) — minimum 70% of viewport height as a floor (the "~60–70%" range from Clarifications resolves to 70vh as the concrete minimum), width following the widened content container (FR-001) — using `hdurl` when present, rather than a fixed small/square container.
- **FR-004**: The system MUST validate the dimensions/quality signal of a received image before presenting it as a successful observation, using a fixed absolute minimum-resolution threshold (`naturalWidth`/`naturalHeight` below 600×600px — see Clarifications); images failing that check MUST NOT be displayed, and MUST NOT trigger an error/failure-worded state either.
- **FR-005**: The system MUST sanitize the `explanation` text field (strip known NASA boilerplate suffixes and stray whitespace/tabs) before display.
- **FR-006**: The mobile header MUST present the language switcher as part of the same visually-grouped row as navigation, at all widths down to 360px.
- **FR-007**: The mobile navigation MUST provide a visible affordance when it overflows horizontally, and/or MUST be restructured so every nav item is reachable without relying on undiscoverable scroll.
- **FR-008**: The NEO week-range navigator label MUST remain legible without wrapping past two lines, and without overlapping adjacent prev/next controls, at mobile widths.
- **FR-009**: All body and label text/background color pairs in the active design tokens MUST meet WCAG AA contrast (≥4.5:1 normal text, ≥3:1 large text ≥18px/14px-bold).
- **FR-010**: Native date input controls (or their replacements) MUST present dates consistent with the app's fixed `'pt'` locale, not the browser's default locale.
- **FR-011**: Layout and image changes made under this spec MUST NOT regress Largest Contentful Paint (LCP) versus the current baseline, and MUST NOT introduce new Cumulative Layout Shift (CLS) — the image-quality check (FR-004) in particular must not delay or shift the hero image's initial paint (e.g., validate after paint / reserve space via existing aspect-ratio box, not block render on a synchronous check).
- **FR-012**: When an image fails the FR-004 check, **or** when the provider request fails entirely (network error, timeout, 5xx/429/503 — the existing `BR-098`/`ErrorState` cases), the system MUST substitute the missing visual with one image selected at random from a small, self-hosted, curated set of high-resolution fallback space images (the "Fallback Imagery Set"), bundled with the app and served from the same origin/CDN as the rest of the static assets (no new external dependency — consistent with the self-hosted-fonts precedent, `plan.md` §23.1). The substitution MUST always be accompanied by a brief, honest, non-alarming disclosure that this is a substitute visual, not the real photo for the requested date — never presented or worded as if it were real data for that date (consistent with the "never fabricate scientific information" principle, `orbit-context.md` §9 / "Ciência").
- **FR-013**: When FR-012 applies due to total provider failure (not just a low-res image), the existing error/retry affordance (`ErrorState`, `BR-098`) MUST remain available but MUST NOT be the visually dominant element — the Fallback Imagery Set image takes the primary visual role, with a small, honest indication that something failed and a way to retry, never fully hidden.

### Key Entities

- **Design Tokens** (`src/styles/_tokens.scss`): existing color/spacing/typography custom properties — this feature adjusts values and adds breakpoint tokens, it does not introduce a new entity.
- **MediaViewer / image presentation contract**: gains a new implicit state ("substituted by fallback") alongside existing loading/empty/error states already defined per `BR-098` error taxonomy — this is a presentation-layer state, not a new BFF error code (the image loads with 200 OK; the degradation is a client-side quality judgment). It is deliberately **not** worded or styled as an error state — see Fallback Imagery Set.
- **Fallback Imagery Set**: a small (~5–10), self-hosted, curated collection of high-resolution space images bundled with ORBIT and served from the app's own origin/CDN (consistent with the existing self-hosted-assets philosophy for fonts, `plan.md` §23.1 — deliberately not an external image service, so the fallback cannot fail for the same reason it exists to protect against). Used as a substitute both when FR-004's quality check fails (degraded-but-200-OK image) and when the provider request fails entirely (FR-012/FR-013 — total communication failure). Randomly selected per occurrence. Always paired with a disclosure caption; never presented as the actual observation for the requested date.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a 1440px viewport, average unused (empty background, non-content) horizontal space across the four audited routes drops from the current ~35–55% to under 20%.
- **SC-002**: `/near-earth-objects` renders ≥3 columns of cards at 1440px and ≥2 at 820px, down from 1 column at both widths today.
- **SC-003**: Zero WCAG AA contrast failures on body/label text, down from at least one measured failure (4.19:1) today.
- **SC-004**: 100% of nav items reachable at 360–390px width without scroll-discovery guesswork (currently "Sobre" is unreachable without already knowing to scroll).
- **SC-005**: A simulated low-resolution/placeholder image response, **and** a simulated total provider failure (network error/timeout/5xx), both result in a Fallback Imagery Set substitute with disclosure caption in 100% of cases — never the raw broken asset, never a full-page blunt error screen — down from 0% (current silent stretch / full ErrorState takeover) today.
- **SC-006**: LCP and CLS on `/astronomy` and `/near-earth-objects`, measured before and after this feature, show no regression (LCP not slower, CLS not higher) despite the layout/grid/image changes.

## Assumptions

- This spec covers presentation/layout/accessibility only — it does not change Domain, Application, or BFF contracts (`BR-061` BFF boundary stays as-is); the "image quality check" is a Presentation-layer (or thin Infrastructure-mapper) concern, not a new NASA provider capability.
- The current upstream NASA APOD degradation (logo-as-image, generic title) observed on 2026-11-26 is assumed transient and NASA-side; this spec does not depend on NASA fixing it, since the defensive-rendering requirement (FR-004) is valuable independently of today's specific incident.
- Existing component boundaries (Design System "nasce local, sobe a shared na 2ª utilização", `BR-100`) are assumed to still apply — this is a refactor/optimization pass, not a license to invent a parallel component library.
- Desktop breakpoint work targets common laptop/desktop widths (1280–1920px); ultra-wide (>1920px) is explicitly out of scope per Edge Cases.
- The Fallback Imagery Set (FR-012) should be sourced from NASA/public-domain archive imagery (not generic stock), to stay consistent with ORBIT's "dados científicos reais" identity even though these specific images are decorative substitutes, not the day's real observation — exact image selection is implementation detail for `/speckit-plan`, not fixed here.
- No new dependencies are assumed necessary to satisfy FR-001–FR-012 (grid via existing SCSS/CSS, contrast via token adjustment, image check via plain JS/`naturalWidth`/`naturalHeight`) — introducing a library should require its own justification at `/speckit-plan` time, not be assumed here.

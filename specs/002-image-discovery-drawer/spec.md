# Feature Specification: Image Discovery & Detail Drawer

**Feature Branch**: `002-image-discovery-drawer`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "Exploração de Imagens por Tópico e Drawer de Detalhes — (A) drawer de detalhes universal ao clicar em qualquer imagem; (B) botão de download condicionado ao campo copyright; (C) Search a mostrar imagens em vez de cards de texto; (D) exploração por tópico (lua, marte, aurora boreal, etc.) via NASA Image and Video Library, com botão 'ver outras'."

**Context**: Formalizes the product gap registered in `docs/orbit-plan.md` §56 ("FEATURE CANDIDATA — Exploração de Imagens por Tópico e Drawer de Detalhes") and `docs/orbit-context.md` SESSION-014 (2026-11-28): the user identified that ORBIT — a product centered on imagery — exposes too few images per interaction, forcing day-by-day navigation to see one image at a time, with no way to click an image for detail and no way to browse by subject instead of by date. §56 already reflects agreed direction (A/B/C/D below), a validated technical resource, and an explicit list of open decisions; this spec turns that reflection into testable requirements.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Click any image to see its full detail (Priority: P1)

A visitor viewing an astronomical image anywhere in ORBIT (starting with the daily Astronomy image) clicks on it. Instead of needing to navigate away or finding no way to see more, a detail panel opens in place — showing the image, its title, full explanation, and crediting/source information — and the visitor can close it and return to exactly where they were.

**Why this priority**: this is the foundational interaction every other story in this feature depends on (Search, topic gallery) — without it, "click an image for detail" doesn't exist anywhere in the product yet. It also delivers value entirely on its own, immediately, on the one page ORBIT already has real imagery (`/astronomy`).

**Independent Test**: on `/astronomy`, click the daily image; a detail panel opens showing title, explanation and source/credit without a full page navigation; closing it returns to the same scroll position on `/astronomy`.

**Acceptance Scenarios**:

1. **Given** a visitor is viewing the daily Astronomy image, **When** they click on it, **Then** a detail panel opens in place (no full-page navigation) showing the image, its title, full explanation text, and source/credit information.
2. **Given** the detail panel is open, **When** the visitor closes it (close control, overlay click, or Escape key), **Then** the panel closes and the visitor is back on the exact page/scroll position they were on before opening it.
3. **Given** the detail panel is open, **When** a visitor using only a keyboard or a screen reader interacts with it, **Then** focus is trapped inside the panel while open, the panel is announced as a dialog, and focus returns to the triggering image on close.

---

### User Story 2 - Discover images by topic instead of by date (Priority: P1)

A visitor who is interested in a specific subject (e.g. the Moon, Mars, the aurora) — not in "what happened on a specific date" — goes to a new topic-browsing destination, picks a topic from a list, and sees a set of real images about that subject. They can ask to "see more" and get a different set of images for the same topic, without having to hunt through a day-by-day calendar.

**Why this priority**: this is the direct answer to the user's core complaint ("too few images per interaction, too much clicking to see them") and the single biggest new source of product value in this feature — a way to see many relevant images quickly, driven by subject rather than by date.

**Independent Test**: open the new topic destination, select a topic (e.g. "Mars"), confirm real, topic-relevant images are shown; click "see more" and confirm a different set of images appears for the same topic, with no broken/undersized images shown.

**Acceptance Scenarios**:

1. **Given** a visitor opens the topic exploration destination, **When** they select a topic from the available list, **Then** a set of real, visually relevant images for that topic is displayed.
2. **Given** a topic's images are displayed, **When** the visitor clicks "see more" (or equivalent), **Then** a different set of images for the same topic is displayed, with no excessive immediate repetition of images already seen in the current browsing session.
3. **Given** a topic's images are displayed, **When** any individual image fails the existing image-quality check (below the established minimum resolution), **Then** that image is silently excluded from the set shown — never presented broken, undersized, or stretched.
4. **Given** a visitor has clicked "see more" enough times to exhaust all available images for a topic, **When** they click it again, **Then** the system communicates clearly that there are no further new images for now, rather than silently repeating images or showing an error.
5. **Given** a visitor clicks on any image shown in the topic exploration destination, **When** the click registers, **Then** the same detail panel described in User Story 1 opens for that image.

---

### User Story 3 - Download only when it's actually free to download (Priority: P2)

A visitor viewing an image's detail wants to save it. If the image has no named copyright holder (NASA-genuine, public domain), they see a direct "Download" action. If the image belongs to a named photographer/copyright holder, they see a "View source / credit" action instead — never a direct download — so ORBIT never encourages redistributing someone else's work without friction.

**Why this priority**: directly addresses a real legal/ethical gap confirmed during research (not every NASA-associated image is public domain); it depends on the detail panel from User Story 1 existing first, so it is secondary to it, but it is a correctness/trust issue, not a cosmetic one.

**Independent Test**: open the detail panel for an image with no credited copyright holder — confirm a direct "Download" action is shown; open it for an image with a named copyright holder — confirm "Download" is replaced by "View source/credit" linking to attribution, never offering a direct download.

**Acceptance Scenarios**:

1. **Given** an image's source has no copyright holder on record, **When** its detail panel is open, **Then** a direct "Download" action is shown.
2. **Given** an image's source has a named copyright holder on record, **When** its detail panel is open, **Then** no direct "Download" action is shown; instead a "View source/credit" action is shown, linking to the original source/credit rather than downloading the file.

---

### User Story 4 - Search results show images, not just text (Priority: P2)

A visitor searching by date sees their results primarily as recognizable images (for the daily Astronomy image and, where available, other result types) rather than text-only description cards, and can click any result image to open the same detail panel from User Story 1.

**Why this priority**: consistent with and reinforces the other stories, but it is an improvement to an existing page rather than new capability — correctly secondary to Stories 1 and 2.

**Independent Test**: run a Search by date that returns an Astronomy result; confirm the result is shown as a clickable image thumbnail (not a text-only card) and clicking it opens the detail panel.

**Acceptance Scenarios**:

1. **Given** a Search returns an Astronomy result for the requested date, **When** results are displayed, **Then** the result is shown as an image thumbnail representing that result, not a text-only card.
2. **Given** a Search result is shown as an image thumbnail, **When** the visitor clicks it, **Then** the same detail panel described in User Story 1 opens for that result's image.

### Edge Cases

- What happens when the topic image source is temporarily unavailable or errors out while browsing a topic? The system must communicate this clearly (consistent with ORBIT's existing error-handling approach) rather than showing an empty or broken gallery.
- What happens when a topic genuinely has very few or zero real images available? The system must say so rather than padding the result with irrelevant images just to fill space.
- What happens when a visitor clicks "see more" rapidly, multiple times in quick succession? The system must not issue a flood of duplicate requests or show a flash of empty/broken state between swaps.
- What happens when the detail panel is open and the visitor navigates using the browser's back button? Closing via back-navigation must not leave the app in a broken or inconsistent state.
- What happens when an image's copyright field contains an ambiguous or unusual value (not simply empty or a clean name)? The system must default to the more cautious behavior (treat as credited — "View source/credit", never offer direct download) rather than guessing in favor of unrestricted download.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a detail panel ("drawer") that opens in place, without a full page navigation, when a user clicks an eligible image, starting with the daily Astronomy image.
- **FR-002**: The detail panel MUST display, at minimum, the image, its title, its full explanation/description text, and its source/credit information — including, whenever a copyright holder's name is on record, that name as plain readable text (not only the Download/View-source action from FR-005/FR-006 — the action and the human-readable credit text are both required, distinctly).
- **FR-003**: Users MUST be able to close the detail panel (via explicit close control, clicking outside it, and the Escape key) and return to the exact prior view, with scroll/navigation state preserved.
- **FR-004**: The detail panel MUST be operable via keyboard alone and MUST be exposed to assistive technology as a dialog, with focus trapped while open and returned to the triggering element on close.
- **FR-005**: System MUST show a direct "Download" action in the detail panel only when the image's source has no recorded copyright holder.
- **FR-006**: System MUST show a "View source/credit" action (linking to the original source/credit, never triggering a direct file download) in the detail panel whenever the image's source has a recorded copyright holder.
- **FR-007**: The "Download" and "View source/credit" actions MUST be mutually exclusive for any given image — never both shown at once, and ambiguous/unusual copyright values MUST resolve to "View source/credit" (the more cautious behavior), never to "Download".
- **FR-008**: System MUST provide a topic-based image exploration destination, distinct from the existing date-based Astronomy navigation, reachable without requiring the user to already know a specific date.
- **FR-009**: System MUST offer users a selectable list of topics; for the initial release, the available topic list is: Moon, Mars, Sun, Aurora, Jupiter, Venus, Milky Way (7 topics; Pluto and a generic "Planet" topic are explicitly excluded from v1 — see Clarifications).
- **FR-010**: For a selected topic, system MUST display a set of real images relevant to that topic, retrieved live rather than from a fixed/static set.
- **FR-011**: Users MUST be able to request "see more" for the current topic and receive a different set of images for the same topic, with no excessive immediate repetition within the same browsing session.
- **FR-012**: System MUST never display a broken or degraded image anywhere images are discovered. For a single large/hero image (the detail panel), this means reusing the existing minimum-resolution quality check already used elsewhere in ORBIT. For small grid thumbnails (the topic exploration destination), where that same minimum-resolution floor does not apply (thumbnails are intentionally small by design, not degraded), this means excluding any thumbnail that fails to load at all. Both are the same underlying guarantee — never show broken/unusable imagery — applied at the resolution appropriate to what's being displayed.
- **FR-013**: When a topic's available images are exhausted (no further new images to show), system MUST clearly communicate this to the user rather than silently repeating already-seen images or presenting an error.
- **FR-014**: System MUST display Search results for the Astronomy result type as clickable image thumbnails rather than text-only description cards, each opening the detail panel from FR-001 when clicked.
- **FR-015**: Any image shown anywhere in the product that is eligible to open the detail panel MUST be clearly, visibly indicated as interactive (not indistinguishable from a static/decorative image) — applies uniformly to the daily Astronomy image, every topic exploration grid tile, and every Search result thumbnail; none of these three surfaces is exempt.
- **FR-016**: On mobile viewports, the detail panel MUST present as a bottom sheet (rising from the bottom edge, leaving the triggering page partially visible/dimmed behind it), not a full-screen modal or a desktop-style side panel.

### Key Entities *(include if feature involves data)*

- **Discovered Image**: An image surfaced through topic exploration or search, outside of the existing day-specific Astronomy observation. Key attributes: topic it was retrieved for, thumbnail/display image reference, title/caption if available, link back to its original source. **Deliberately has no per-item copyright/credit field** — reliable public-domain status cannot be asserted per image from this source (see FR-007's "ambiguous → cautious" rule), so every Discovered Image is treated as credited by default (see `research.md` §5 for the resolved design).
- **Image Topic**: A named subject a user can browse by (e.g. "Mars", "Aurora"). Key attributes: display name (user-facing), and an internal mapping to whatever search terms are needed to retrieve relevant real images for it.
- **Detail Panel Content**: The unified set of information shown when any eligible image is clicked — image, title, explanation/description, and copyright/credit — regardless of whether the image came from the daily Astronomy observation, Search, or topic exploration.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can view full detail for any eligible image (title, explanation, credit) without ever leaving the page they were on — 0 full-page navigations triggered by opening a detail panel.
- **SC-002**: From a single visit to the topic exploration destination, a user can view at least 20 distinct images for one topic across repeated "see more" actions before any image repeats.
- **SC-003**: 100% of images with a recorded copyright holder never display a direct "Download" action — verified across a representative sample of real images with and without credit.
- **SC-004**: Search results for the Astronomy result type are recognizable as an image before being clicked, for 100% of results that include image data.
- **SC-005**: Opening the detail panel for an image already visible on screen feels instantaneous to the user (no visible loading state for already-loaded image data).

## Assumptions

- The initial topic list (FR-009) is a starting set, not presumed final or exhaustive — expanding it later is a content change, not a new feature.
- The exact wording of the "View source/credit" action and its surrounding explanatory text is a content/UX-writing decision made during implementation, not fixed by this spec, as long as it never implies a direct download.
- Technical mechanics of "see more" (how large a batch of images is fetched at once, how long results are cached) are an implementation decision for the planning phase, not a product-facing requirement — this spec only requires the user-visible behavior (new images, no excessive repetition, clear end-of-results messaging).
- Whether "topic" exploration becomes its own architectural bounded context or remains outside bounded-context modeling (as `Knowledge` already does, per `plan.md` §51) is a modeling decision for the planning phase, not a product requirement.
- The existing image-quality gate (minimum resolution check, already used for the daily Astronomy image) is reused as-is for this feature, not redesigned.
- NEO (Near-Earth Object) cards are **out of scope** for the detail panel in this feature — NEO data has no associated image today, and sourcing one is unrelated new work, not part of directions A/B/C/D already reflected in `plan.md` §56.2. Deferred to a future feature.

## Clarifications

### Session 2026-11-29

- Q: Final topic list for v1 (FR-009) — proposed 7 (Moon, Mars, Sun, Aurora, Jupiter, Venus, Milky Way), dropping Pluto and a generic "Planet" topic from the original 9 suggested in `plan.md` §56.2? → A: proposed 7-topic list accepted automatically after no user response within 60s (confirm or correct when available). Pluto excluded (not technically a planet, ambiguous classification); generic "Planet" excluded (too broad for a useful image-search query).
- Q: Should NEO (Near-Earth Objects) gain an image + detail panel in this feature? → A: out of scope, accepted automatically after no user response within 60s (confirm or correct when available) — see Assumptions.
- Q: Mobile presentation of the detail panel — bottom sheet, full-screen modal, or side panel? → A: bottom sheet, accepted automatically after no user response within 60s (confirm or correct when available) — see FR-016.

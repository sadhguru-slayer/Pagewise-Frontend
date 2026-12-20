# PageWise Design Principles

*European editorial minimalism meets calm, high-craft product tooling.*

## Core Pillars

1. **Canvas Before Containers**
   - Content lives directly on `#090A0F`. Do not wrap every section, metric, or list row inside bordered rounded boxes.
   - Separate hierarchy with whitespace, alignment, type scale, and single `1px` hairlines (`border-white/[0.07]`).
   - Reserve elevated surfaces (`#0C0E14` / `#0E1016`) strictly for modals, drawers, and paper specimen trays.

2. **Typography**
   - **Display (`font-display` / Newsreader):** Page titles, empty-state headlines, large dashboard numerals, and landing editorial headings.
   - **Interface (`font-sans` / Geist):** Body copy, labels, navigation, buttons, and table text.
   - **Measurements (`font-mono` / Geist Mono, `tabular-nums`):** Millimeters, dates, counts, scores, invoice numbers, and quota ratios.

3. **Color Restraint (<5% Accent Rule)**
   - **Primary action:** Crisp white button (`bg-white text-zinc-950`).
   - **Single brand accent:** Warm copper `#C88A58` (hover `#B87A47`, soft `#D49A6A`) for thin active indicators, focus rings, key eyebrows, and specimen rules.
   - **Semantic only:** Emerald (paid / ≥80% ATS), amber (warning), rose (danger / failed / exhausted).
   - **Avoid:** Competing decorative hues (`indigo`, `sky`, `purple`, `blue`, legacy `#4ECDC4` teal).

4. **Earned Icons & Zero Emojis**
   - Never wrap icons inside tinted square boxes on metric cards, headers, or list rows.
   - Never mix raw emojis (`★`, `🔒`, `🎯`) with Lucide vector icons.
   - Keep icons monochrome `15–16px`, `strokeWidth={1.6}`, `text-zinc-500` → `text-zinc-100` on active/hover.

5. **Quietly Addictive Craft Loops**
   - Show the artifact (white A4 paper thumbnail against the dark canvas).
   - Surface one clear next step (`Continue drafting` strip on Overview).
   - Use hover-reveal for secondary row actions so the resting UI stays serene.
   - Keep navigation stationary across `/dashboard` and `/settings` via `WorkspaceShell`.

## Pagewise Principles

| Route | Role | Key Visual Rule |
|---|---|---|
| `/` (Landing) | Proof through paper | Tactile A4 sheet hero, hairline editorial bands, Newsreader display voice. |
| `/dashboard` (Overview) | Calm studio desk | Single `Continue drafting` strip + open 4-stat row + A4 miniature shelf. |
| `/dashboard?tab=resumes` | The archive | Underline filters & search, list/grid toggle, zero emojis. |
| `/dashboard?tab=targets` | Application planning | Hairline ledger of tailored copies + slim match progress bars. |
| `/dashboard?tab=templates` | Type specimen book | Large A4 thumbnail + single caption line; no nested spec boxes. |
| `/dashboard?tab=exports` | Delivery ledger | Pure hairline table, plain mono format label, hover actions. |
| `/dashboard?tab=metrics` | Instrument panel | Underline period filter, `2px` hairline quota meters, one footnote. |
| `/settings` | Quiet ledger | Persistent workspace sidebar + underline tabs + 2-column `SettingsRow`. |
| `/pricing` | Honest comparison | 3 calm columns, copper highlight only on recommended tier, hairline FAQ. |
| `/builder` *(Phase 2)* | Focused studio | Keep the A4 sheet supreme; trim panel chrome and borders to match. |

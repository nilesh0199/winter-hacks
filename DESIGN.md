# DESIGN.md — Secret Santa, Sorted

Anti-slop UI contract for all contributors and AI agents working on `nilesh0199/winter-hacks`, combining **Winter Stationery Dispatch** aesthetics with **Rauno Freiberg / Emil Kowalski / Paco Coursey** design engineering restraint.

## 1. Visual Identity ("Winter Stationery Dispatch")
- **Palette (strictly restricted — no indigo/purple defaults):**
  - Paper canvas: `#F8F6F2` (`surface`)
  - Elevated card stock: `#FFFFFF` (`surface-card`)
  - Recessed tint: `#EFECE6` (`surface-subtle`)
  - Primary ink: `#161615` (`ink`)
  - Secondary stone ink: `#5C5852` (`ink-muted`)
  - Primary brand accent: `#14532D` (Deep Pine Green)
  - Secondary festive highlight: `#991B1B` (Winter Crimson — reserved for wax seals, bows, destructive holds, and shortlist hearts)
  - Structural borders: `1px solid rgba(22, 22, 21, 0.13)` with optional inner hairline framing (`ring-1 ring-inset ring-black/[0.06]`) — avoid puffy drop shadows.

## 2. Typography Contrast & Radius Hierarchy
- **Display / Editorial Titles (`font-serif`):** `Newsreader` (with `italic` accents for cities, greetings, and stationery signatures).
- **UI & Forms (`font-sans`):** `DM Sans` for clean legibility.
- **Metadata & Codes (`font-mono`):** `JetBrains Mono` for `GIFT-XXXX` codes, budgets, timezones, fit percentages, and dispatch stamps.
- **Strict Radius Hierarchy (no toy `rounded-2xl` / `rounded-3xl` bubbles):**
  - Primary stationery containers: `rounded-lg` (`8px`)
  - Nested inputs, buttons, and inner panels: `rounded-md` (`6px`)
  - Segmented navigation pills remain `rounded-full` for tactile clarity.

## 3. Anti-Slop Layout Rules
- **No glowing eyebrow pills** (`✨ Supercharge...`) above headings.
- **No pastel pill soup**: Replace repeating row pills with crisp `6px` inline status dots and clean monospace labels.
- **No icon soup**: Keep icons strictly on global navigation and primary action triggers — strip decorative icons from repeating directory rows and metadata strings.
- **No card-in-card nesting**: Group related sections using `1px` hairline dividers (`divide-y`, `border-t`) and whitespace rather than boxing every sub-element.
- **Purposeful craft**: Keep high-frequency controls instant; anchor menus to trigger origins; preserve tactile human signatures (`WaxSealStamp`, `HoldToConfirmButton`, `SleepingCatIllustration`, `WinterVillageFooter`, `SantaHero`, `PasswordInput`).

## 4. Dual Theme & Mobile Ergonomics
- **Day ("Winter Stationery Dispatch")** uses the warm paper palette above; **Night ("Twilight Alpine")** switches cleanly to deep alpine twilight glass surfaces (`src/app/globals.css`) while keeping strong WCAG text contrast and accessible password visibility toggles on every secret input.
- **Persistent Mobile Navigation**: Keep the floating bottom nav bar pinned on scroll (`src/components/site/site.css`) so mobile visitors can always switch routes without scrolling back to the top.

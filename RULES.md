# Repository Rules — Human Contributors & AI Coding Agents

Mandatory collaboration, security, and UI rules for `nilesh0199/winter-hacks` (**Secret Santa, Sorted**).

---

## Part 1 — Git & Collaboration Rules

### For All Contributors
1. **Work via Forks & Feature Branches**: Never develop directly on `main` or push directly to the upstream repo without a PR.
2. **Coordinate First**: Discuss feature scope and impacted files with the team before editing.
3. **Protect Secrets**: Never commit `.env`, `.env.local`, `.data/`, AWS credentials, `APP_SEAL_SECRET`, `JWT_SECRET`, `GROQ_API_KEY`, `GEMINI_API_KEY`, or `AWS_COGNITO_CLIENT_SECRET`.
4. **Verify Before Shipping**: Run `npm test` and `npm run build`, and manually test affected UI flows in a browser with zero console errors before opening a PR.
5. **Owner Controls Merging**: Only the repository owner (`nilesh0199`) reviews, approves, and merges Pull Requests.

### Mandatory Rules for AI Coding Agents (Antigravity, Copilot, Cursor, etc.)
1. **First Commit Must Be Manual**:
   - The repository owner makes the initial `git init` and first Git commit manually using their own GitHub account.
   - AI agents **must not** run `git init`, create the initial commit, or commit/push on the owner's behalf before the first manual commit is confirmed.
2. **Git Identity & Attribution**:
   - Before any future commit (only when explicitly asked by the owner), inspect `git config user.name` and `git config user.email`.
   - Confirm both belong to the owner (`nilesh0199` / owner's GitHub email). Never use an AI agent's, bot's, or third party's identity, and never modify `git config` without permission.
3. **Git Safety**:
   - Check `git branch` and `git status` before any Git operation.
   - Never overwrite or discard uncommitted changes, and never force-push, delete branches, or reset commits without explicit permission.
   - Never commit unless the repository owner explicitly asks.
4. **Truthful Verification**:
   - Run the project locally, execute `npm test` and `npm run build`, and verify changes in the browser before claiming anything works.

---

## Part 2 — Architecture & Privacy Invariants

1. **Organizer-Blind Guarantee**:
   - Never return `receiverId`, decrypted assignments, participant delivery addresses, wishlists, or chat contents from organizer endpoints (`src/lib/sanitize.ts`, `src/app/api/exchanges/[code]/route.ts`).
2. **Cryptographic Sealing**:
   - Assignments must remain encrypted via `sealAssignment` (`src/lib/crypto/seal.ts`, AES-256-GCM) at rest.
3. **Matching Correctness**:
   - Changes to `src/lib/matching/` must preserve Hall diagnostic correctness, exclusion symmetry/blocking checks, no 2-cycles when enabled, and minimal-change dropout repair (`npm test` covers these invariants).
4. **Resilient Fallbacks**:
   - Persistence (`DynamoStorageAdapter` via Amazon DynamoDB when `DYNAMODB_EXCHANGES_TABLE` & `DYNAMODB_USERS_TABLE` are set, with `FileStorageAdapter` fallback locally), Auth (`username/password` fallback alongside Amazon Cognito Google OAuth), and Zero-Waste Gift Fit Check (3-tier Groq → Gemini → built-in deterministic analyzer) must continue working cleanly when external API keys or AWS env vars are absent locally.

---

## Part 3 — Design & Motion Standards (`DESIGN.md`)

1. **Anti-Slop Aesthetic**: Maintain both Day (**Winter Stationery Dispatch**: `#F8F6F2` surface, `#14532D` pine accent, `#991B1B` crimson highlight, crisp `1px` hairlines) and Night (**Twilight Alpine**) themes with Newsreader + DM Sans + JetBrains Mono. No purple/neon AI gradients, emoji clutter, or nested boxes.
2. **1:1 Loading Skeletons**: Every skeleton loader (`src/components/ui/SkeletonCard.tsx`) must mirror the exact layout structure of its target page and animate with the left-to-right `.skeleton-shimmer` sweep.
3. **Real Assets Over Hand-Drawn Clutter**: Use bundled Lottie assets (`public/festive/*.json` via `HolidayDecorations` and `src/assets/animations/sleeping-cat.json`), `RealSnowCanvas`, and existing UI primitives rather than crude inline SVG doodles.
4. **Brand Consistency**: Use `<BrandLogo />` (`public/logo.jpg`) linking to `/`, keep browser `<title>` as `"Secret Santa, Sorted"`, keep mobile bottom navigation pinned while scrolling, and keep the `Team: Bugging Bad` footer colophon intact.

# Secret Santa, Sorted

**Team Bugging Bad** · Winter Hacks (`github.com/nilesh0199/winter-hacks`)

A constraint-aware, organizer-blind, remote-first Secret Santa platform built with Next.js 15 App Router, TypeScript, and Tailwind CSS. Engineered to solve exclusion bottlenecks before the draw, survive late participant dropouts without spoiling assignments, and prevent wasted gifts using a 3-tier Zero-Waste Gift Fit analyzer.

---

## Key Capabilities

1. **Pre-Draw Feasibility Diagnostics** (`src/lib/matching/feasibility.ts`)
   - Runs Kuhn's maximum bipartite matching and extracts Hall's Marriage Theorem witnesses before the draw to explain exact exclusion bottlenecks in plain language.
2. **Fair Constrained Matching** (`src/lib/matching/solver.ts`)
   - Uses MRV randomized backtracking and MCMC edge-swap mixing, with optional mutual-pair (`A ↔ B`) prevention (`minCycleLength = 3`).
3. **Minimal-Change Dropout Repair** (`src/lib/matching/repair.ts`)
   - Attempts a 1-change **Direct Bypass** (`W → X → Y` becomes `W → Y`) when someone drops out after the draw.
   - Falls back to exact minimum-cost bipartite matching (Hungarian algorithm + cycle-safe branch-and-bound) when exclusions block a direct bypass.
4. **Organizer-Blind Sealing & 2-Channel Anonymous Chat** (`src/lib/crypto/seal.ts`, `src/app/api/reveal/[token]/chat/route.ts`)
   - Assignments are sealed with **AES-256-GCM**. Organizer endpoints strip assignments, delivery addresses, wishlists, and chat messages.
   - Participants communicate across two isolated channels: `To <Recipient>` (your identity hidden as `Your Secret Santa`) and `From My Santa` (giver identity hidden from you).
5. **Zero-Waste AI Gift Fit Check (3-Tier Fallback)** (`src/lib/gift-fit/analyzer.ts`)
   - Checks a giver's gift idea against the recipient's interests, sizes, and allergies/restrictions using Groq (`GROQ_API_KEY`, default `openai/gpt-oss-20b`) → Gemini (`GEMINI_API_KEY`, default `gemini-3.5-flash-lite`) → built-in deterministic smart analyzer so it never breaks offline or without API keys.
6. **Account Privacy & Flexible Authentication** (`src/lib/auth/`)
   - Supports **Username & Password** (salted `scrypt`, no email required) and **Google Sign-In via Amazon Cognito (OAuth2 + PKCE)** backed by `HttpOnly` JWT sessions (`jose`), plus fallback Group Code + Name / PIN access.
7. **Indian-First Multi-Timezone & Currency Ledger** (`src/lib/currencies.ts`)
   - Defaults to **INR (₹)** and **Asia/Kolkata (IST)** while prioritizing Indian & global timezones with live local-time conversion, host-deadline conversion, and quiet-hours indicators.
8. **Tactile UI, Lottie & Interactive Physics**
   - Mascot logo & favicon (`public/logo.jpg`, `src/app/icon.jpg`), Lottie sleeping cat (`NotFound`) and Noto animated gift unwrap, `@palakonweb`-inspired cursor air-draft snowfall footer (`RealSnowCanvas`), Hold-to-Confirm draw/dropout safety button, Wax Seal tactile stamp, sleeping cat 404/error recovery, and 1:1 layout-matched shimmer skeletons.

---

## Project Structure

```text
├── public/                     # Static assets (brand logo.jpg)
├── src/
│   ├── app/                    # Next.js App Router pages, icons, loading boundaries & API routes
│   │   ├── account/            # JWT Account & Privacy Hub (/account)
│   │   ├── api/                # Auth, Exchanges, Reveals, Chat, Gift-Check, Health endpoints
│   │   ├── demo/               # Interactive Graph & Dropout Repair Sandbox (/demo)
│   │   ├── e/[organizerCode]/  # Organizer Workspace (/e/[organizerCode])
│   │   └── r/[token]/          # Participant Reveal Portal (/r/[token])
│   ├── assets/animations/      # Bundled local Lottie JSON animations
│   ├── components/             # Interactive dashboards, forms, modals & UI primitives
│   └── lib/
│       ├── auth/               # JWT, scrypt password hashing, Cognito PKCE, reveal guards
│       ├── crypto/             # AES-256-GCM sealing & thread key derivation
│       ├── gift-fit/           # 3-tier Zero-Waste Gift Fit analyzer + Vitest tests
│       ├── matching/           # Feasibility, MRV/MCMC solver, Hungarian dropout repair + tests
│       └── storage/            # Swappable StorageAdapter (.data/exchanges.json locally)
├── DESIGN.md                   # Winter Stationery Dispatch anti-slop UI contract
├── CONTRIBUTING.md             # Fork-and-PR workflow for contributors
├── RULES.md                    # Mandatory human & AI coding agent rules
├── Dockerfile                  # Standalone production container for AWS App Runner / ECS
└── .env.example                # Environment variable template (never commit .env files)
```

---

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment (optional for local dev; safe fallback defaults are built in)**

   ```bash
   cp .env.example .env.local
   ```

3. **Run unit tests**

   ```bash
   npm test
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) to create an exchange, [http://localhost:3000/demo](http://localhost:3000/demo) for the Algorithm Sandbox, or [http://localhost:3000/account](http://localhost:3000/account) for authentication & exchange recovery.

5. **Production build check (required before PRs)**

   ```bash
   npm test && npm run build
   ```

---

## AWS Hosting Readiness

- **Compute**: `next.config.ts` uses `output: "standalone"` paired with `Dockerfile` and `/api/health` for **AWS App Runner**, **Amazon ECS**, or **AWS Amplify**.
- **Authentication**: Pre-wired for **Amazon Cognito** Hosted UI (Google OAuth2 + PKCE via `/api/auth/cognito/google` & `/api/auth/cognito/callback`) alongside local JWT username/password fallback.
- **Persistence**: Uses `StorageAdapter` (`src/lib/storage/adapter.ts`) so `.data/exchanges.json` can be swapped cleanly for Amazon DynamoDB or RDS without touching routes or solvers.
- **Required Production Secrets**: Set `APP_SEAL_SECRET`, `JWT_SECRET`, and `NEXT_PUBLIC_APP_URL` in AWS environment configuration before deploying.

---

## Contributing & Rules

All human contributors and AI coding agents must read [CONTRIBUTING.md](CONTRIBUTING.md), [RULES.md](RULES.md), and [DESIGN.md](DESIGN.md) before making changes to `nilesh0199/winter-hacks`.

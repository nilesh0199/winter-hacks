# Secret Santa, Sorted

**Team Bugging Bad** · Built for **WeMakeDevs × AWS Winter Hacks**

**Live App:** [se-fa4a1739adc3467198c1d7e12df6b227.ecs.ap-southeast-2.on.aws](https://se-fa4a1739adc3467198c1d7e12df6b227.ecs.ap-southeast-2.on.aws) · **YouTube Demo:** [The Story Behind Secret Santa, Sorted](https://www.youtube.com/watch?v=2oOvU4MXZXw)

Normal Secret Santa apps just pull names from a hat. Add couples, late dropouts, or an organizer who shouldn't peek — and they break. **Secret Santa, Sorted** is a constraint-aware, organizer-blind gift exchange platform built with Next.js 15, TypeScript, Tailwind CSS, and Framer Motion, deployed live on **Amazon ECS Express Mode** with **Amazon DynamoDB** and **Amazon Cognito**.

---

## Key Features

1. **One-Link Group Rooms & Host Controls** (`src/app/create`, `src/app/join/[joinCode]`, `src/components/OrganizerDashboard.tsx`)
   - Hosts must sign in before creating an exchange so rooms are never lost, then share a single join link (`/join/[joinCode]`).
   - Hosts can optionally join or leave their own exchange (`includeHost` at creation, or one-click `Join exchange` / `Leave` / `Open my portal` in the room dashboard).
   - Guests join with a display name (spaces supported), optional wishlist/Vibe Deck, and a 4-digit PIN lock with clear recovery hints and accessible show/hide password eye toggles (`PasswordInput.tsx`).

2. **Pre-Draw Feasibility Diagnostics** (`src/lib/matching/feasibility.ts`)
   - Runs Kuhn's maximum bipartite matching and extracts Hall's Marriage Theorem witnesses before the draw to explain impossible exclusion rules in plain English.

3. **Fair Constrained Matching** (`src/lib/matching/solver.ts`)
   - Uses MRV randomized backtracking and MCMC edge-swap mixing, with optional mutual-pair (`A ↔ B`) prevention (`minCycleLength = 3`).

4. **Minimal-Change Dropout Repair** (`src/lib/matching/repair.ts`)
   - Attempts a 1-link **Direct Bypass** (`W → X → Y` becomes `W → Y`) when a participant drops out after the draw, preserving everyone else's match.
   - Falls back to exact minimum-cost bipartite matching (Hungarian algorithm + cycle-safe branch-and-bound) when exclusions block a direct bypass.

5. **Organizer-Blind Sealing & 2-Channel Anonymous Chat** (`src/lib/crypto/seal.ts`, `src/app/api/reveal/[token]/chat/route.ts`)
   - Assignments are sealed at rest with **AES-256-GCM**. Organizer endpoints strip assignments, delivery addresses, wishlists, and chat messages (`src/lib/sanitize.ts`).
   - Participants message across two isolated anonymous channels (`To <Recipient>` and `From My Santa`) using Santa codenames only.

6. **Zero-Waste AI Gift-Fit Check (3-Tier Fallback)** (`src/lib/gift-fit/analyzer.ts`)
   - Evaluates a gift idea against the recipient's wishlist, sizes, and restrictions via **Groq** (`GROQ_API_KEY`, default `openai/gpt-oss-20b`) → **Google Gemini** (`GEMINI_API_KEY`, default `gemini-3.5-flash-lite`) → built-in deterministic Smart Analyzer so it never breaks offline or without API keys.

7. **Flexible Authentication** (`src/lib/auth/`)
   - **Google Sign-In via Amazon Cognito** (OAuth 2.0 + PKCE via `/api/auth/cognito/google` and `/api/auth/cognito/callback`).
   - **Username & Password** (salted `scrypt`, no email required) backed by `HttpOnly` JWT sessions (`jose`).
   - **4-digit PIN Lock** for guest reveal portals, with host PIN reset support.

8. **Indian-First Multi-Timezone & Currency Ledger** (`src/lib/currencies.ts`)
   - Defaults to **INR (₹)** and **Asia/Kolkata (IST)** with live timezone conversion, shipping/reveal deadline validation, and quiet-hours indicators.

9. **Tactile UI, Day/Night Themes & Mobile Navigation**
   - Animated Santa helicopter hero (`src/components/hero/SantaHero.tsx`), Golden Ticket scratch-off reveal (`GiftUnwrapBox.tsx`), Wax Seal draw ceremony, Day (**Winter Stationery Dispatch**) & Night (**Twilight Alpine**) themes, persistent mobile bottom navigation bar, and layout-matched `.skeleton-shimmer` loaders.

---

## AWS Production Architecture (`ap-southeast-2`)

```mermaid
flowchart LR
  User["Browser (Host / Guest)"] --> ECS["Amazon ECS Express Mode (Next.js 15)"]
  ECR["Amazon ECR (Docker image)"] --> ECS
  SM["AWS Secrets Manager"] -.-> ECS
  ECS --> CW["Amazon CloudWatch Logs"]
  ECS --> DDB["Amazon DynamoDB (ss_exchanges, ss_users)"]
  User --> COG["Amazon Cognito + Google OAuth"]
  COG --> ECS
  ECS --> AI["Groq (primary) / Gemini (fallback)"]
```

| AWS Service / Tool | Role in This Project |
| :--- | :--- |
| **Amazon ECR** | Stores the multi-stage standalone Docker image (`secret-santa-sorted`). |
| **Amazon ECS Express Mode** | Runs the live Next.js 15 container (`1 vCPU / 2 GB`, port `3000`, `/api/health` checks). |
| **Amazon DynamoDB** | Persists exchanges (`ss_exchanges`) and user accounts (`ss_users`) in On-Demand mode (auto-enabled when both table env vars are set). |
| **Amazon Cognito** | Managed User Pool, OAuth domain, and Google Sign-In (`openid profile email`, PKCE). |
| **AWS Secrets Manager** | Stores production signing secrets and AI API keys (`secret-santa-sorted/prod`). |
| **Amazon CloudWatch Logs** | Captures container runtime logs and health diagnostics. |
| **IAM** | Separates `ecsTaskExecutionRole` (ECR pulls / logs / secrets) and `ecsSecretSantaTaskRole` (DynamoDB runtime access). |
| **AWS SDK for JavaScript v3** | `@aws-sdk/client-dynamodb` and `@aws-sdk/lib-dynamodb` power `src/lib/storage/dynamoStore.ts`. |
| **AWS CLI v2** | Used to authenticate Docker and push tagged images to ECR. |

> **Local fallback:** When `DYNAMODB_EXCHANGES_TABLE` and `DYNAMODB_USERS_TABLE` are unset, the app transparently falls back to `FileStorageAdapter` (`.data/exchanges.json`). When `RESEND_API_KEY` is unset, notification previews write to `data/notifications-outbox.json`.

---

## App Routes

| Route | Purpose |
| :--- | :--- |
| `/` | Animated Santa helicopter hero and feature overview |
| `/features` | Detailed breakdown of constraints, privacy, and AI gift checks |
| `/how` | Step-by-step guide (`/how-it-works` permanently redirects here with `308`) |
| `/faq` | Common questions about security, PIN locks, and AI fallback |
| `/privacy`, `/terms` | Privacy guarantees and terms of use |
| `/create` | Auth-gated room creation wizard (budget, dates, optional host self-join) |
| `/join/[joinCode]` | Shareable one-link guest join & PIN portal entry |
| `/e/[organizerCode]` | Organizer workspace (exclusions, feasibility check, seal draw, dropout repair, host join/leave) |
| `/r/[token]` | Participant portal (Golden Ticket reveal, anonymous 2-channel chat, Gift-Fit Check) |
| `/demo` | Interactive graph & dropout repair sandbox (no sign-in required) |
| `/account` | Sign in / register, Google Sign-In, hosted & joined exchange recovery |
| `/api/health` | Container health endpoint used by Docker and ECS |

---

## Project Structure

```text
├── public/
│   ├── logo.jpg                # Brand mascot logo
│   ├── festive/                # 3D Fluent PNGs, character art & Noto Lottie JSON stickers
│   └── santa/                  # Santa helicopter hero sprites, rotor blur assets & gift cutouts
├── src/
│   ├── app/
│   │   ├── (marketing)/        # /, /features, /how, /faq, /privacy, /terms
│   │   ├── account/            # Auth & exchange hub (/account)
│   │   ├── api/                # Auth (JWT + Cognito), Exchanges, Join, Reveal, Chat, Gift-Check, Health
│   │   ├── create/             # Auth-gated room creation (/create)
│   │   ├── demo/               # Algorithm & dropout repair sandbox (/demo)
│   │   ├── e/[organizerCode]/  # Organizer dashboard (/e/[organizerCode])
│   │   ├── join/[joinCode]/    # Guest join portal (/join/[joinCode])
│   │   └── r/[token]/          # Participant reveal & chat portal (/r/[token])
│   ├── assets/animations/      # Bundled sleeping-cat Lottie JSON (404 / error states)
│   ├── components/
│   │   ├── hero/               # Animated Santa helicopter hero
│   │   ├── site/               # Marketing layout, sticky mobile nav, home sections
│   │   └── ui/                 # Reusable UI primitives (PasswordInput, Modal, DateTimePicker, skeletons, etc.)
│   └── lib/
│       ├── auth/               # JWT, scrypt hashing, Cognito PKCE, guards, rate limiting
│       ├── crypto/             # AES-256-GCM sealing & thread key derivation
│       ├── gift-fit/           # 3-tier AI Gift-Fit analyzer + Vitest tests
│       ├── matching/           # Feasibility (Kuhn/Hall), MRV/MCMC solver, Hungarian repair + tests
│       ├── notifications/      # Resend email helper + local dev outbox fallback
│       └── storage/            # StorageAdapter interface, FileStorageAdapter, DynamoStorageAdapter
├── .env.example                # Environment variable template (never commit real .env files)
├── Dockerfile                  # Multi-stage standalone production image for ECS
├── CONTRIBUTING.md             # Fork-and-PR workflow
├── DESIGN.md                   # Day/Night visual identity & anti-slop UI contract
└── RULES.md                    # Engineering, security & AI agent rules
```

---

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create a local env file (optional — safe fallbacks are built in for local dev)**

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

   Visit [http://localhost:3000](http://localhost:3000), try the algorithm sandbox at [/demo](http://localhost:3000/demo), or create an exchange at [/create](http://localhost:3000/create).

5. **Full verification before opening a PR**

   ```bash
   npx tsc --noEmit && npm test && npm run build
   ```

---

## Environment Variables

See [`.env.example`](.env.example) for the complete template.

| Variable | Required in Prod | Description |
| :--- | :---: | :--- |
| `APP_SEAL_SECRET` | Yes | 32+ char secret for AES-256-GCM assignment sealing |
| `JWT_SECRET` | Yes | Secret for signing `HttpOnly` JWT session cookies (falls back to `APP_SEAL_SECRET`) |
| `NEXT_PUBLIC_APP_URL` | Yes | Public origin URL used for Cognito OAuth callbacks |
| `DYNAMODB_EXCHANGES_TABLE` | For DynamoDB | DynamoDB table name for exchanges (e.g. `ss_exchanges`) |
| `DYNAMODB_USERS_TABLE` | For DynamoDB | DynamoDB table name for user accounts (e.g. `ss_users`) |
| `AWS_REGION` | For DynamoDB | AWS region for DynamoDB SDK calls (e.g. `ap-southeast-2`) |
| `AWS_COGNITO_REGION` | For Google Sign-In | Region of your Cognito User Pool (e.g. `ap-southeast-2`) |
| `AWS_COGNITO_USER_POOL_ID` | For Google Sign-In | Cognito User Pool ID |
| `AWS_COGNITO_CLIENT_ID` | For Google Sign-In | Cognito App Client ID |
| `AWS_COGNITO_CLIENT_SECRET` | If confidential client | Cognito App Client Secret |
| `AWS_COGNITO_DOMAIN` | For Google Sign-In | Cognito managed login domain URL |
| `GROQ_API_KEY` | Optional | Primary LLM key for Gift-Fit Check (`GROQ_MODEL` defaults to `openai/gpt-oss-20b`) |
| `GEMINI_API_KEY` | Optional | Fallback LLM key (`GEMINI_MODEL` defaults to `gemini-3.5-flash-lite`) |
| `RESEND_API_KEY` | Optional | Enables email alerts (`NOTIFY_FROM_EMAIL` configures sender) |
| `DATA_DIR` | Optional | Local JSON storage directory when DynamoDB is unset (default `.data`) |
| `PORT` | Optional | HTTP server port (default `3000`) |

---

## Docker Build & Push to Amazon ECR

```bash
# 1. Authenticate Docker with ECR (replace account ID & region)
aws ecr get-login-password --region ap-southeast-2 \
  | docker login --username AWS --password-stdin <ACCOUNT_ID>.dkr.ecr.ap-southeast-2.amazonaws.com

# 2. Build and push with both commit SHA and latest tags
TAG=$(git rev-parse --short HEAD)
docker build -t secret-santa-sorted:$TAG .
docker tag secret-santa-sorted:$TAG <ACCOUNT_ID>.dkr.ecr.ap-southeast-2.amazonaws.com/secret-santa-sorted:$TAG
docker tag secret-santa-sorted:$TAG <ACCOUNT_ID>.dkr.ecr.ap-southeast-2.amazonaws.com/secret-santa-sorted:latest
docker push <ACCOUNT_ID>.dkr.ecr.ap-southeast-2.amazonaws.com/secret-santa-sorted:$TAG
docker push <ACCOUNT_ID>.dkr.ecr.ap-southeast-2.amazonaws.com/secret-santa-sorted:latest
```

When updating the **Amazon ECS Express Mode** service, select the new image by **digest or commit-SHA tag** so ECS pulls the fresh build reliably.

---

## Contributing & Rules

All human contributors and AI coding agents must read [CONTRIBUTING.md](CONTRIBUTING.md), [RULES.md](RULES.md), and [DESIGN.md](DESIGN.md) before making changes to `nilesh0199/winter-hacks`.

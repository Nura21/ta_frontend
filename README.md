# Digital Book — Wizarding Grand Library Frontend

Production-ready **Next.js (App Router + TypeScript)** frontend for the **Digital Book Catalog Platform**, integrated with the **Laravel JWT REST API** backend.

## Features & Architecture
- **Authentication (JWT)**: Login (`/login`), Register, session verification (`GET /auth/me`), Logout (`POST /auth/logout`), and automatic `401` token cleanup & redirect.
- **Full CRUD Modules**:
  - **The Great Hall (`/dashboard`)** — Pensieve realm filter, 3 live KPI cards, 3 Chart.js analytics charts, and overview table.
  - **The Enchanted Bookshelf (`/books`)** — List, Create, Update, Delete, debounced search, author/publisher filters, sorting, and server-side pagination.
  - **Hall of Master Authors (`/authors`)** — Full CRUD with linked tome counts and `409 Conflict` referential guard.
  - **Wizarding Publishing Houses (`/publishers`)** — Full CRUD with linked tome counts and `409 Conflict` referential guard.
  - **The Arcane Lexicon (`/lexicon`)** — Searchable & category-filterable 18-term wizarding glossary.
- **Dual-Layer Validation & Error Handling**: Pre-submit **Zod** schema validation (`src/lib/validation.ts`) + verbatim Laravel `422` field errors, `409 Conflict` toasts, `401` auto-logout, global Error Boundary (`src/app/error.tsx`), and custom `404` page (`src/app/not-found.tsx`).
- **Native `fetch` Client & Context API**: Zero Axios / Redux overhead (`src/lib/apiClient.ts`, `AuthContext`, `ToastContext`, `OwlContext`).
- **Signature Magical UI**: Astrolabe intro (`1450ms`), Fierce Owl Familiar with Dark Gnarled Branch, and Custom Magic Wand Cursor with sparkling bead trail.

> Ingin memahami alur kode lebih dalam? Baca [FLOW.md](./FLOW.md) (panduan alur step-by-step untuk pemula) dan [ARCHITECTURE.md](./ARCHITECTURE.md) (arsitektur & peta error handling).

---

## Project Structure

```text
ta_frontend/
├── .github/workflows/ci.yml        # GitHub Actions CI (lint, type-check, test, build)
├── .env.example                    # Environment variable template (tracked in git)
├── .env.local                      # Local environment config (gitignored, copied from .env.example)
├── src/
│   ├── app/
│   │   ├── (protected)/            # Auth-guarded admin routes
│   │   │   ├── layout.tsx          # AuthGuard + Sidebar/Navbar/Footer/Owl shell
│   │   │   ├── dashboard/page.tsx  # The Great Hall (KPIs & 3 Chart.js visualizations)
│   │   │   ├── books/page.tsx      # Books CRUD + search, filters, sort, pagination
│   │   │   ├── authors/page.tsx    # Authors CRUD + 409 guard
│   │   │   ├── publishers/page.tsx # Publishers CRUD + 409 guard
│   │   │   └── lexicon/page.tsx    # 18-term Arcane Lexicon
│   │   ├── login/page.tsx          # Astrolabe Intro + Login/Register Grimoire
│   │   ├── layout.tsx              # Root layout (Cinzel + Inter fonts + AppProviders)
│   │   ├── page.tsx                # Smart redirect (/dashboard or /login)
│   │   ├── error.tsx               # Global React Error Boundary
│   │   ├── not-found.tsx           # Custom 404 page
│   │   ├── icon.svg                # Digital Book favicon
│   │   └── globals.css             # Tailwind CSS v4 + design tokens + keyframes
│   ├── components/
│   │   ├── brand/                  # DigitalBookLogo SVG component
│   │   ├── layout/                 # Sidebar, Navbar, Footer
│   │   ├── magic/                  # AstrolabeIntro, OwlCompanion, WandCursorTrail
│   │   ├── modals/                 # GrimoireModal (CRUD), EvanescoModal (Delete)
│   │   ├── providers/              # AppProviders (Toast, Owl, Auth)
│   │   └── ui/                     # ToastContainer, SpellActionButtons
│   ├── context/                    # AuthContext, ToastContext, OwlContext
│   ├── data/                       # arcaneLexicon.ts (18 terms)
│   ├── lib/
│   │   ├── apiClient.ts            # Native fetch wrapper + JWT + error parser
│   │   └── validation.ts           # Zod schemas for all forms
│   └── types/api.ts                # Shared TypeScript API contracts
├── tests/
│   ├── unit/                       # Jest + React Testing Library unit/component tests
│   └── performance/lighthouserc.json
├── ARCHITECTURE.md                 # Architecture & error-handling guide
├── FLOW.md                         # Beginner-friendly code reading flow
└── README.md
```

---

## Prerequisites

Make sure you have the following installed locally:
- **Node.js** `v20+` (includes `npm`)
- **Laravel REST API Backend** running locally (default: `http://127.0.0.1:8000/api`) with CORS enabled for `http://localhost:3000`

---

## Installation & Instructions to Run Locally

### Quick Start (1 Command — First Time or Anytime)
After cloning the repository, you only need **one command**:
```bash
git clone <your-repository-url>
cd ta_frontend
npm run app
```
`npm run app` (`scripts/run.mjs`) automatically runs every setup & verification step in order:
1. Copies `.env.example` → `.env.local` automatically if `.env.local` does not exist yet (never overwrites existing `.env.local`).
2. Runs `npm install` automatically if `node_modules` is missing.
3. Runs `npm test` to verify all unit & component tests pass.
4. Starts the Next.js development server at **[http://localhost:3000](http://localhost:3000)**.

Optional flags:
- Production build + start in 1 command: `npm run app -- --prod`
- Skip tests for faster restarts: `npm run app -- --skip-test`

---

### Manual Step-by-Step Setup (Alternative)

### 1. Clone the Repository
```bash
git clone <your-repository-url>
cd ta_frontend
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables (`.env.local`)
Copy `.env.example` into `.env.local`:

**macOS / Linux (Bash/Zsh):**
```bash
cp .env.example .env.local
```

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env.local
```

Verify the contents of `.env.local` match your running Laravel API base URL (without trailing slash):
```env
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api
```

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | Yes | `http://127.0.0.1:8000/api` | Base URL of the Laravel REST API (used by `src/lib/apiClient.ts`) |

### 4. Start the Development Server
```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.
- If unauthenticated, you will be redirected to `/login`.
- You can sign in with an existing backend account or click **Sign the Parchment** to register a new user.

### 5. Run Production Build Locally (Optional)
```bash
npm run build
npm run start
```

---

## Verification, Testing & Performance

```bash
# Run ESLint
npm run lint

# Run TypeScript strict type-check
npm run type-check

# Run unit & component tests (Jest + React Testing Library)
npm test

# Run Lighthouse CI check (after npm run build)
npx @lhci/cli autorun --config=tests/performance/lighthouserc.json
```

---

## Deployment (Vercel) — Automatic SQLite Fallback

1. Push the repository to GitHub (`.github/workflows/ci.yml` automatically verifies lint, type-check, unit tests, and build).
2. Import the repository in **Vercel** (Node.js `22.x` via `engines.node`).
3. **Choose your backend mode**:
   - **Built-in SQLite Mode (Zero-Config Demo on Vercel)**: Deploy directly without setting `NEXT_PUBLIC_API_BASE_URL` (or whenever the primary Laravel API is unreachable). The app automatically switches to built-in Next.js API Route Handlers (`/api/*`) backed by SQLite (`/tmp/digital_book_catalog.sqlite`) with the exact same 5 tables (`ta_mtr_users`, `ta_mtr_authors`, `ta_mtr_publishers`, `ta_trs_books`, `ta_trs_revoked_tokens`), JWT auth, `422` validation, and `409 Conflict` guards.
   - **External Laravel Backend Mode**: Set `NEXT_PUBLIC_API_BASE_URL` in Vercel Environment Variables to your deployed Laravel API URL (e.g., `https://your-laravel-api.example.com/api`).
4. Deploy!

### Seeded SQLite Demo Accounts (Built-in Fallback Mode)
| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@catalog.test` | `Password123!` |
| Editor | `editor@catalog.test` | `Password123!` |

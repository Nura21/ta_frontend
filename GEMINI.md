# Digital Book — Wizarding Grand Library Frontend (`GEMINI.md`)

Complete engineering specification and architecture reference for the **Digital Book** frontend (`ta_frontend`), synced with the current production-ready Next.js 16 implementation.

---

## 1. Project Identity & Tech Stack
- **Brand**: **Digital Book** — *The Restricted & Open Library* (KISS Modern Clarity + Harry Potter Grand Library)
- **Framework**: **Next.js `16.5.1`** (App Router, TypeScript strict, Turbopack, Cache Components + Partial Prefetching)
- **Runtime**: **Node.js `>= 22.13.0`** (uses built-in `node:sqlite` for automatic Vercel/offline SQLite fallback)
- **Styling**: **Tailwind CSS `v4`** (`@tailwindcss/turbopack`, `@layer components`) + custom CSS tokens & GPU-composited `@keyframes` in `src/app/globals.css`
- **Icons & Charts**: `lucide-react`, `chart.js`, `react-chartjs-2`
- **HTTP Client**: Native browser `fetch` API ONLY (`src/lib/apiClient.ts`) + centralized endpoint registry (`src/lib/apiEndpoints.ts`). **No Axios.**
- **State Management**: React Context API (`AuthContext`, `ToastContext`, `OwlContext`). **No Redux/Zustand.**
- **Validation**: Dual-layer — **Zod** (`src/lib/validation.ts`) pre-submit client validation + verbatim **Laravel `422`** server validation feedback.
- **Testing & CI/CD**: Jest + React Testing Library (`tests/unit/`), Lighthouse CI config (`tests/performance/lighthouserc.json`), GitHub Actions CI (`.github/workflows/ci.yml`), and Vercel deployment.

---

## 2. Design System Foundations (WCAG AA Compliant)

### A. Master Color Tokens
| Token | Hex | Usage |
| :--- | :--- | :--- |
| **Deep Ink Navy** | `#090F1E` | Sidebar, Auth Starfield Backdrop, Hero Banners, Table Headers |
| **Slate Ink** | `#0F172A` / `#1E293B` | Primary headings, body text, avatar badge |
| **Digital Blue** | `#2563EB` | Active Nav, Charts, Primary CTAs, Focus Rings |
| **Arcane Sky** | `#38BDF8` | Astrolabe rings, Logo Pixel #2, Wand Hover Shaft, Sparks |
| **Wizarding Gold** | `#F59E0B` / `#FDE68A` | Gold borders, Filigree, Golden Snitch, Time-Turner, Wand Glow |
| **Parchment Ivory** | `#FFFDF8` / `#F7F5EE` | Cards, Sticky Navbar, Shell Background |
| **Connected Emerald** | `#34D399` | Single `10×10px` breathing API status orb (`.api-orb`) |
| **Banish Crimson** | `#9F1239` / `#E11D48` | `Evanesco` buttons, `409 Conflict` Protego toasts, field errors |

### B. Typography Scale (`next/font/google`)
- **Display (`Cinzel`, `.font-arcane`, weights `600`, `700`)**: Auth Brand `30px`, Hero H2 `24px`, Login/Modal headings `20px`, Top Navbar Title `16–18px`.
- **UI (`Inter`, weights `400–700`)**: KPI values `30px tabular-nums`, Body/Table/Inputs `14px`, Buttons/Badges `12px`, Eyebrows/Table Headers `10–11px uppercase`.

### C. Layout & Responsive Shell
- **Desktop Sidebar (`>= 1024px`)**: Sticky hover-expand / auto-collapse push rail (`76px` collapsed icon rail ↔ `256px` expanded on hover with `120ms` leave grace) — smoothly pushes Navbar and content right without overlapping page titles.
- **Mobile & Tablet (`< 1024px`)**: Off-canvas slide-in drawer with backdrop blur, triggered by Navbar hamburger button, closed by backdrop click, `×`, `Escape`, or route selection.
- **Sticky Top Navbar (`64px`)**: Clean `Cinzel` page title (no decorative star badge), Head Librarian profile dropdown (`min(268px, calc(100vw - 1.5rem))`) with Golden Snitch toggle switch, segmented scale control (`56 | 76 | 96 | 120px`), and `Mischief Managed (Nox)` logout action.
- **API Status Indicator**: Single `10×10px` emerald breathing orb (`.api-orb`, `2.1s`) next to `GRAND LIBRARY` in the sidebar, with dynamic tooltip (*Laravel REST API* vs *Built-in SQLite API*).

---

## 3. Backend API Contract & Automatic SQLite Fallback

### A. Centralized Endpoint Registry (`src/lib/apiEndpoints.ts`)
| Key (`API_ENDPOINTS.*`) | Path | Methods |
| :--- | :--- | :--- |
| `api_register` | `/auth/register` | `POST` |
| `api_login` | `/auth/login` | `POST` |
| `api_me` | `/auth/me` | `GET` |
| `api_logout` | `/auth/logout` | `POST` |
| `api_books` | `/books` | `GET`, `POST` |
| `api_book_by_id(id)` | `/books/{id}` | `GET`, `PUT`, `DELETE` |
| `api_authors` | `/authors` | `GET`, `POST` |
| `api_author_by_id(id)` | `/authors/{id}` | `GET`, `PUT`, `DELETE` |
| `api_publishers` | `/publishers` | `GET`, `POST` |
| `api_publisher_by_id(id)` | `/publishers/{id}` | `GET`, `PUT`, `DELETE` |

### B. Automatic `/up` Health Probe & SQLite Fallback
- **Health Route (`src/app/up/route.ts` → `GET /up`)**: Probes Laravel's `<origin>/up` server-side (1500ms timeout, zero CORS issues).
  - If Laravel `/up` responds `200 OK` → uses **Laravel REST API** (`NEXT_PUBLIC_API_BASE_URL`).
  - If Laravel `/up` is unreachable OR running on **Vercel (`VERCEL=1`)** without an external API URL → automatically switches to **Next.js Built-in SQLite API (`/api/*`)**.
- **Built-in SQLite Schema (`src/lib/server/sqliteDb.ts`)**: Mirrors all 5 Laravel tables identically (`ta_mtr_users`, `ta_mtr_authors`, `ta_mtr_publishers`, `ta_trs_books` with `ON DELETE RESTRICT`, `ta_trs_revoked_tokens`), `scrypt` password hashing, `HS256` JWT signing (`src/lib/server/jwtAuth.ts`), `422` validation, and `409 Conflict` Protego guards.
- **Auto-Seeded Demo Accounts (SQLite Mode)**:
  - Admin: `admin@catalog.test` / `Password123!`
  - Editor: `editor@catalog.test` / `Password123!`

---

## 4. Screens & Modules
1. **Auth & Intro (`/login`)**: `1450ms` Astrolabe intro → fixed `64×64px` Digital Book SVG + Enchanted Grimoire Login/Register card, icon-only `32×32px` Time-Turner replay button, zero hardcoded demo credentials on screen.
2. **The Great Hall (`/dashboard`)**: Hero banner, Pensieve Realm Filter (`All Realms`, `Spellbooks`, `Master Authors`, `Houses`), 3 KPI cards, 3 Chart.js visualizations (Vertical Bar, Horizontal Bar, Smooth Area Line), and numbered overview tables.
3. **The Enchanted Bookshelf (`/books`)**: Full CRUD with `No` pagination-aware row numbering, clearable debounced `Accio` search, custom `.grimoire-select` Author/Publisher/Sort dropdowns, Reset Filters bar, `GrimoireModal`, and `EvanescoModal`.
4. **Hall of Master Authors (`/authors`)**: Full CRUD with `No` row numbering, linked tome counts, and `409 Conflict` Protego guard.
5. **Wizarding Publishing Houses (`/publishers`)**: Full CRUD with `No` row numbering, linked tome counts, and `409 Conflict` Protego guard.
6. **The Arcane Lexicon (`/lexicon`)**: Complete 18-term wizarding dictionary (`01–18`) with real-time `Accio` search and category filter pills (`All`, `Spells & Charms`, `Library & Lore`, `Artifacts & Creatures`).

---

## 5. Signature Magical Micro-Interactions
1. **Astrolabe Intro (`src/components/magic/AstrolabeIntro.tsx`)**: `128×128px` SVG with `18s` CW outer dashed ring, `24s` CCW inner diamond, 2 orbiting sparks (`52px` radius), `1450ms` duration, zero linear progress bars.
2. **Free-Flying Evasive Golden Snitch (`src/components/magic/GoldenSnitchCompanion.tsx`)**: Mounted globally in `AppProviders.tsx` (active from `/login` through every protected route). Roams freely across the entire viewport via Quadratic Bezier swoops (`520–760ms`), features a cursor-proximity radar (`~100px`) that makes it instantly flee away from the approaching cursor (`260–400ms`, `easeOutQuint`, golden stardust burst), supports configurable scale (`56/76/96/120px`, capped `72px` on mobile), and respects `prefers-reduced-motion`.
3. **Spinning Time-Turner Data Loader (`src/components/magic/WizardingLoader.tsx`)**: 3D multi-axis golden gyroscopic rings surrounding a miniature hourglass with shimmering falling sand; applied uniformly across all chart and table data loading states (logout/auth transition preserves the `64×64px` Digital Book logo).
4. **Custom Magic Wand Cursor & Sparkling Bead Trail (`src/components/magic/WandCursorTrail.tsx`)**: `32×32px` inline SVG walnut wand cursor (hotspot `6, 6`), sky-blue hover state on interactive elements & `#golden-snitch`, and `36ms`-throttled 5-color stardust beads (`720ms` drop fade, removed at `740ms`).

---

## 6. Current Directory Structure
```text
ta_frontend/
├── .github/workflows/ci.yml        # GitHub Actions CI (Node 22: lint, type-check, test, build)
├── scripts/run.mjs                 # 1-command launcher (`npm run app`)
├── src/
│   ├── app/
│   │   ├── (protected)/            # layout.tsx, dashboard/, books/, authors/, publishers/, lexicon/
│   │   ├── api/                    # Built-in SQLite API routes (auth/, books/, authors/, publishers/)
│   │   ├── up/route.ts             # Server-side Laravel /up health probe
│   │   ├── login/page.tsx          # Astrolabe Intro + Grimoire Auth
│   │   ├── error.tsx               # Global React Error Boundary
│   │   ├── not-found.tsx           # Custom 404 Scroll Not Found page
│   │   ├── icon.svg                # Digital Book favicon
│   │   ├── layout.tsx              # Root fonts & AppProviders
│   │   ├── page.tsx                # Smart auth redirect
│   │   └── globals.css             # Tailwind v4 + @layer components + keyframes
│   ├── components/
│   │   ├── brand/DigitalBookLogo.tsx
│   │   ├── layout/{Sidebar,Navbar,Footer}.tsx
│   │   ├── magic/{AstrolabeIntro,GoldenSnitchCompanion,WizardingLoader,WandCursorTrail}.tsx
│   │   ├── modals/{GrimoireModal,EvanescoModal}.tsx
│   │   ├── providers/AppProviders.tsx
│   │   └── ui/{ToastContainer,SpellActionButtons}.tsx
│   ├── context/{AuthContext,ToastContext,OwlContext}.tsx
│   ├── data/arcaneLexicon.ts
│   ├── lib/{apiClient,apiEndpoints,validation}.ts
│   ├── lib/server/{sqliteDb,jwtAuth}.ts
│   └── types/{api.ts,node-sqlite.d.ts}
├── tests/
│   ├── unit/{apiClient,validation,GrimoireModal,LoginPage,BooksPage}.test.{ts,tsx}
│   └── performance/lighthouserc.json
├── ARCHITECTURE.md
├── FLOW.md
├── GEMINI.md
├── Design System.pdf
└── README.md
```

---

## 7. Quick Commands
```bash
npm run app          # 1-command setup (.env.local + npm install + npm test + npm run dev)
npm run app -- --prod # 1-command production build + start
npm run lint         # ESLint check
npm run type-check   # TypeScript strict check
npm test             # Jest + React Testing Library (5 suites, 18 tests)
npm run build        # Production build
```

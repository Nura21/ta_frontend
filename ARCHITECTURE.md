# Arsitektur, Cara Membaca Kode & Panduan Error Handling — Digital Book

Dokumen ini menjelaskan arsitektur frontend **Digital Book (Next.js App Router + TypeScript)**, urutan terbaik untuk membaca kode, bagaimana aplikasi merespon setiap jenis error, serta evaluasi *best practices* yang sudah diterapkan.

---

## 1. Gambaran Besar Arsitektur (Layered KISS Architecture)

Aplikasi ini dibangun dengan pola **Layered Architecture** yang sederhana, modular, dan mudah dipelihara (*Keep It Simple, Stupid*):

```mermaid
flowchart TD
    A["Types & Validation\nsrc/types/api.ts · src/lib/validation.ts"] --> B["Centralized HTTP Client\nsrc/lib/apiClient.ts (Native fetch)"]
    B --> C["Global State (React Context)\nAuthContext · ToastContext · OwlContext"]
    C --> D["Root & Protected Layouts\napp/layout.tsx · (protected)/layout.tsx"]
    D --> E["Feature Pages\n/login · /dashboard · /books · /authors · /publishers · /lexicon"]
    E --> F["Reusable UI & Magical Components\nModals · Spell Buttons · Astrolabe · Owl · Wand Trail"]
```

### Peta Struktur Folder

| Folder / File | Tanggung Jawab |
| :--- | :--- |
| `src/types/api.ts` | Kontrak tipe TypeScript untuk response Laravel (`ApiResponse`, `PaginatedResponse`, `Book`, `Author`, `Publisher`, `User`). |
| `src/lib/validation.ts` | Schema validasi **Zod** untuk semua form (`loginSchema`, `registerSchema`, `bookSchema`, `authorSchema`, `publisherSchema`) + helper `validateForm()`. |
| `src/lib/apiClient.ts` | Satu-satunya gerbang HTTP (`fetch`). Mengurus base URL dari `.env`, header `Authorization: Bearer <token>`, parsing error JSON Laravel, dan trigger auto-logout `401`. |
| `src/context/AuthContext.tsx` | State autentikasi (`user`, `token`, `isAuthenticated`), aksi `login` / `register` / `logout` / `refreshMe`, status `apiOnline`, serta `catalogCounts` untuk badge sidebar. |
| `src/context/ToastContext.tsx` | State antrean notifikasi toast (`success`, `info`, `error`) dengan auto-dismiss `3000ms`. |
| `src/context/OwlContext.tsx` | Preferensi Owl Familiar (`enabled` & `sizePx`: `56/76/96/120px`) yang sinkron dengan `localStorage` via `useSyncExternalStore`. |
| `src/components/providers/AppProviders.tsx` | Merangkai semua Context Provider + `WandCursorTrail` + `ToastContainer` di level root. |
| `src/app/layout.tsx` & `globals.css` | Root HTML, font `Cinzel` + `Inter`, design tokens, custom wand cursor, dan seluruh `@keyframes` animasi. |
| `src/app/error.tsx` & `not-found.tsx` | React Error Boundary untuk crash tak terduga dan halaman `404` khusus. |
| `src/app/login/page.tsx` | Halaman publik Auth (Stage 1 Astrolabe Intro → Stage 2 Enchanted Grimoire Login/Register). |
| `src/app/(protected)/layout.tsx` | **AuthGuard** + shell admin (`Sidebar`, `Navbar`, `Footer`, `OwlCompanion`). |
| `src/app/(protected)/*` | 5 halaman modul utama: `dashboard`, `books`, `authors`, `publishers`, dan `lexicon`. |
| `src/components/modals/*` | Modal reusable `GrimoireModal` (Create/Edit) dan `EvanescoModal` (Delete confirmation). |
| `src/components/magic/*` | 3 komponen animasi khas: `AstrolabeIntro`, `OwlCompanion`, dan `WandCursorTrail`. |
| `tests/unit/*` | Unit & component test (Jest + React Testing Library). |

---

## 2. Cara Membaca Kode (Urutan Langkah demi Langkah)

Jika ingin memahami alur aplikasi secara cepat tanpa bingung melompat-lompat file, baca dengan urutan berikut:

1. **Mulai dari pintu masuk aplikasi**
   - Baca `src/app/layout.tsx` → lihat bagaimana font dimuat dan `AppProviders` membungkus seluruh aplikasi.
   - Baca `src/app/page.tsx` → halaman `/` hanya memeriksa status login lalu me-redirect ke `/dashboard` atau `/login`.
2. **Pahami data & koneksi ke Laravel**
   - Baca `src/types/api.ts` → lihat bentuk JSON yang diharapkan dari backend.
   - Baca `src/lib/apiClient.ts` → pahami fungsi `apiRequest`, `apiGet`, `apiPost`, `apiPut`, `apiDelete`, kelas `ApiError`, dan `extractFieldErrors`.
   - Baca `src/lib/validation.ts` → lihat semua aturan validasi input sebelum request dikirim.
3. **Pahami manajemen sesi & notifikasi**
   - Baca `src/context/AuthContext.tsx` → lihat alur bootstrap (`GET /auth/me`), penyimpanan token di `localStorage`, dan handler `401`.
   - Baca `src/context/ToastContext.tsx` → lihat bagaimana komponen mana pun memanggil `showToast(message, type)`.
4. **Pahami proteksi route & tata letak**
   - Baca `src/app/(protected)/layout.tsx` → lihat bagaimana route di dalam grup `(protected)` diproteksi dari user yang belum login.
   - Baca `src/components/layout/Sidebar.tsx` dan `Navbar.tsx` → navigasi, emerald breathing API orb, dan dropdown profil Head Librarian.
5. **Pahami pola CRUD (cukup baca 1 halaman untuk mengerti semuanya)**
   - Baca `src/app/(protected)/books/page.tsx` — semua halaman CRUD (`books`, `authors`, `publishers`) memakai pola identik:
     1. State list + `meta` pagination + filter/search (debounce `300ms`) + sort.
     2. `load*()` memanggil `apiGet(...)` dan mengupdate tabel.
     3. `handleSubmit()` memvalidasi dengan Zod → memanggil `apiPost`/`apiPut` → jika sukses tutup modal + `showToast` + refresh list & sidebar counts; jika gagal tampilkan `formError` & `fieldErrors`.
     4. `handleConfirmDelete()` memanggil `apiDelete` → menangani sukses atau `409 Conflict`.
6. **Pahami visual & animasi**
   - Baca `src/app/globals.css` bersama `src/components/magic/AstrolabeIntro.tsx`, `OwlCompanion.tsx`, dan `WandCursorTrail.tsx`.

---

## 3. Sistem Error Handling & Cara Aplikasi Merespon Setiap Error

Error handling di aplikasi ini disusun dalam **5 lapisan** agar setiap jenis kegagalan (dari typo user sampai crash React) direspon dengan jelas, aman, dan tidak membuat layar blank.

```mermaid
flowchart LR
    U["User Submit / Action"] --> L1{"Lapis 1: Validasi Zod\n(validation.ts)"}
    L1 -- "Tidak Valid" --> UI1["Blokir request\nTampilkan pesan merah di bawah input"]
    L1 -- "Valid" --> L2{"Lapis 2: apiClient.ts\n(fetch ke Laravel)"}
    L2 -- "Network/CORS Error" --> UI2["Throw ApiError(NETWORK_ERROR)\nTampilkan Alert / Toast merah"]
    L2 -- "HTTP 401" --> L3["Clear JWT + Toast backend\nRedirect otomatis ke /login"]
    L2 -- "HTTP 422" --> UI3["Alert form + errors.<field>[0]\ndi bawah tiap input"]
    L2 -- "HTTP 409 Conflict" --> UI4["Tutup modal Evanesco\nTampilkan Protego Toast merah"]
    L2 -- "HTTP 404 / 500" --> UI5["Tampilkan pesan backend\nvia Alert / Toast merah"]
    L2 -- "HTTP 2xx" --> OK["Update UI + Toast sukses\nRefresh list & sidebar counts"]
```

### Tabel Respon Aplikasi per Skenario Error

| Skenario Error | Di Mana Ditangkap | Respon Aplikasi di UI |
| :--- | :--- | :--- |
| **Input kosong / format salah** (email invalid, password < 8 karakter, konfirmasi tidak cocok, ISBN salah, tahun di luar rentang) | `validateForm()` di `src/lib/validation.ts` sebelum `fetch` dipanggil | Request **tidak dikirim** ke backend. Input diberi border merah (`grimoire-input-error`, `aria-invalid="true"`) dan pesan error muncul tepat di bawah input terkait. Error otomatis hilang saat user mulai memperbaiki input tersebut. |
| **Validasi Server Gagal (`HTTP 422`)** (misalnya ISBN duplikat, email sudah terdaftar) | `apiClient.ts` → `extractFieldErrors(error)` di `catch` form | Banner alert merah muncul di bagian atas form (`error.message` dari Laravel) **dan** pesan detail `errors.<field>[0]` tampil verbatim di bawah masing-masing field. |
| **Sesi Habis / Token Dicabut (`HTTP 401`)** | `apiClient.ts` (`response.status === 401`) → `unauthorizedHandler` di `AuthContext.tsx` | Token JWT di `localStorage` langsung dihapus, state `user` direset, muncul toast merah berisi pesan asli backend, lalu user diarahkan otomatis ke `/login`. |
| **Hapus Data yang Masih Dipakai (`HTTP 409 Conflict`)** (misalnya hapus Author/Publisher yang masih punya Books) | `apiDelete()` → `catch` di `authors/page.tsx` & `publishers/page.tsx` | Modal Evanesco ditutup dan muncul **red Protego toast** (`4200ms`) berisi pesan penolakan dari Laravel tanpa menghapus data. |
| **Server Error (`HTTP 500`) / Resource Tidak Ada (`HTTP 404`)** | `apiClient.ts` → `catch` di halaman terkait | Pesan error dari response Laravel ditampilkan di form alert (untuk aksi submit) atau toast merah (untuk aksi load/delete). |
| **Backend Mati / Tidak Terjangkau / CORS Error** | `try/catch` `fetch` di `src/lib/apiClient.ts` (`code: "NETWORK_ERROR"`) | Aplikasi tidak crash; menampilkan pesan informatif bahwa backend Laravel tidak dapat dijangkau dan menyarankan cek `NEXT_PUBLIC_API_BASE_URL` serta server Laravel. |
| **Halaman / URL Salah (`404 Route`)** | `src/app/not-found.tsx` | Menampilkan halaman *Scroll Not Found (404)* bertema Grimoire dengan tombol kembali ke `/dashboard`. |
| **Error Runtime / Render Tak Terduga** | `src/app/error.tsx` (Next.js Error Boundary) | Menangkap error React sebelum membuat layar putih, mencatatnya ke console, dan menampilkan tombol **Try Again** (`reset()`) serta link kembali ke `/dashboard`. |

---

## 4. Evaluasi Best Practices yang Sudah Diterapkan

### Yang Sudah Memenuhi Standar Industri
1. **Single Source of Truth untuk HTTP (`src/lib/apiClient.ts`)**: Tidak ada `fetch` liar di komponen; semua header, auth token, query string, dan error parsing terpusat di satu modul.
2. **Type-Safe End-to-End**: `TypeScript strict` + schema **Zod** (`z.infer`) memastikan data yang dikirim ke API selalu bersih, ter-trim, dan bertipe tepat (`number` untuk `published_year`/`author_id`/`publisher_id`, `null` untuk teks opsional kosong).
3. **Dual-Layer Validation (UX + Integrity)**: Validasi cepat di sisi client (Zod) menghemat request sia-sia, sementara validasi `422` & `409` Laravel tetap menjadi sumber kebenaran akhir.
4. **React 19 Clean Patterns**: Menggunakan `useSyncExternalStore` untuk `localStorage` (bebas hydration mismatch), bebas `setState` sinkron di dalam `useEffect`, serta animasi GPU-composited (`transform: translate3d`) dengan dukungan `prefers-reduced-motion`.
5. **Aksesibilitas & Interaksi Modal**: Atribut `role="dialog"`, `aria-modal="true"`, `aria-invalid`, `aria-live="polite"`, penutupan modal via klik backdrop maupun tombol `Escape`, serta tombol icon-only yang selalu memiliki `aria-label`.
6. **Automated Quality Gates**: ESLint (`0 warnings/errors`), `tsc --noEmit`, 17 unit & component test (Jest + RTL), Lighthouse CI config, dan workflow GitHub Actions (`.github/workflows/ci.yml`).

### Catatan Keamanan & Pengembangan Lanjutan (Opsional untuk Produksi Skala Besar)
- **Penyimpanan JWT (`localStorage` vs `HttpOnly Cookie`)**: Saat ini JWT disimpan di `localStorage` agar 100% kompatibel dengan skema `Authorization: Bearer <token>` dari REST API Laravel standar. Jika nanti backend Laravel mendukung cookie-based JWT (`HttpOnly; Secure; SameSite=Lax`), memindahkan token ke `HttpOnly` cookie akan memberi perlindungan ekstra terhadap XSS.
- **Monitoring Produksi**: Untuk skala produksi besar, `console.error` di `src/app/error.tsx` dapat disambungkan ke error tracker seperti Sentry.

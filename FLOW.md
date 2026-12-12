# Panduan Membaca Kode Dari Nol (FLOW.md)

Dokumen ini dibuat khusus supaya kamu bisa **mengikuti alur aplikasi seperti membaca cerita** — mulai dari pertama kali browser dibuka, login, masuk dashboard, tambah/hapus data, sampai logout — lengkap dengan **file mana saja yang berjalan secara berurutan**.

---

## Pemanasan 1 Menit: Mengenal 6 "Peran" di Frontend Next.js

Bayangkan aplikasi ini seperti sebuah **Perpustakaan**:

1. **`layout.tsx` (Kerangka Bangunan)** — Bagian yang selalu tetap tampil (Sidebar, Navbar, Footer, Font). Isi ruangannya berubah-ubah di dalam `{children}`.
2. **`page.tsx` (Isi Halaman)** — Setiap folder di dalam `src/app/` otomatis menjadi URL. Contoh:
   - `src/app/login/page.tsx` → alamat `/login`
   - `src/app/(protected)/books/page.tsx` → alamat `/books` *(folder pakai tanda kurung `(protected)` tidak ikut jadi URL, cuma untuk mengelompokkan halaman yang wajib login)*.
3. **`Context` (`src/context/*`) (Papan Pengumuman Bersama)** — Tempat menyimpan data yang dipakai banyak halaman sekaligus (misalnya: *siapa user yang sedang login?*, *ada notifikasi toast apa?*, *burung hantu lagi aktif atau mati?*).
4. **`validation.ts` (Satpam Pengecek Formulir)** — Mengecek input user (email valid? kosong? tahun masuk akal?) **sebelum** dikirim ke backend.
5. **`apiClient.ts` (Kurir ke Backend Laravel)** — Satu-satunya file yang mengirim `fetch` ke Laravel, otomatis menempelkan token JWT, dan menerjemahkan error dari server.
6. **`components/*` (Komponen Lepas-Pasang)** — Potongan UI yang bisa dipakai berulang kali (Modal, Tombol Edit/Hapus, Logo, Animasi Burung Hantu).

---

## Flow 1: User Pertama Kali Buka `http://localhost:3000`

Ikuti urutan file berikut dari **1 sampai 4**:

```text
Browser buka "/"
  │
  ▼
1. src/app/layout.tsx
   └─ Muat font Cinzel & Inter, CSS (src/app/globals.css), lalu bungkus semua dengan AppProviders
  │
  ▼
2. src/components/providers/AppProviders.tsx
   └─ Nyalakan 3 Context (ToastProvider, OwlProvider, AuthProvider)
   └─ Pasang WandCursorTrail (efek kursor tongkat) & ToastContainer (wadah notifikasi)
  │
  ▼
3. src/context/AuthContext.tsx  (useEffect bootstrap)
   └─ Cek localStorage: apakah sudah ada token JWT ("digital_book_jwt_token")?
      ├─ TIDAK ADA → isAuthenticated = false, isLoading = false
      └─ ADA       → panggil GET /auth/me lewat src/lib/apiClient.ts
                     ├─ Sukses → simpan data user, isAuthenticated = true
                     └─ Gagal  → hapus token lama, isAuthenticated = false
  │
  ▼
4. src/app/page.tsx
   └─ Cek hasil dari AuthContext:
      ├─ Sudah login → otomatis pindah ke "/dashboard"
      └─ Belum login → otomatis pindah ke "/login"
```

---

## Flow 2: User Login atau Register di `/login`

Saat browser sampai di `/login`, ini urutan file yang bekerja:

1. **`src/app/login/page.tsx`** terbuka.
2. Saat baru muncul (`introActive = true`), halaman memanggil **`src/components/magic/AstrolabeIntro.tsx`**:
   - Memutar lingkaran Astrolabe selama **1450ms** (`1,45 detik`).
   - Setelah selesai, `onComplete()` dipanggil → `introActive` jadi `false` → **Kartu Form Grimoire muncul**.
   - *(Kalau user klik tombol ikon panah melingkar Time-Turner di pojok kanan atas kartu, `AstrolabeIntro` diputar ulang.)*
3. User mengisi **Owl Post Address (`email`)** dan **Secret Incantation (`password`)**, lalu klik **Cast Alohomora** (atau klik **Sign the Parchment** untuk pindah ke mode Register).
4. Fungsi `handleSubmit()` di **`src/app/login/page.tsx`** berjalan:
   - **Langkah A (Cek Satpam / Zod)**: Memanggil `validateForm(loginSchema, ...)` di **`src/lib/validation.ts`**.
     - Jika salah format / kosong → **berhenti di sini**, tidak mengirim ke backend, lalu tampilkan teks merah tepat di bawah input.
   - **Langkah B (Kirim ke AuthContext)**: Jika lolos, panggil `login(...)` di **`src/context/AuthContext.tsx`**.
   - **Langkah C (Kurir ke Laravel)**: `AuthContext` memanggil `apiPost("/auth/login", ...)` di **`src/lib/apiClient.ts`**.
     - Jika **sukses (`200`)**:
       1. `AuthContext` menyimpan `access_token` ke `localStorage` dan menyimpan profil `user`.
       2. `AuthContext` memanggil `showToast(res.message, "success")` → **`src/components/ui/ToastContainer.tsx`** memunculkan notifikasi hijau/biru di pojok kanan atas.
       3. `login/page.tsx` menjalankan `router.replace("/dashboard")`.
     - Jika **gagal (`422` / password salah / network error)**:
       1. `apiClient.ts` melempar `ApiError`.
       2. Blok `catch` di `login/page.tsx` menampilkan pesan error dari Laravel di kotak merah atas form (`formError`) dan di bawah input terkait (`fieldErrors`).

---

## Flow 3: Masuk ke Halaman Terproteksi & Great Hall (`/dashboard`)

Setiap URL di dalam folder `src/app/(protected)/` (`/dashboard`, `/books`, `/authors`, `/publishers`, `/lexicon`) **selalu melewati 1 gerbang yang sama terlebih dahulu**:

```text
User masuk ke "/dashboard" (atau /books, /authors, /publishers, /lexicon)
  │
  ▼
1. src/app/(protected)/layout.tsx  (AuthGuard + Kerangka Shell)
   ├─ Cek useAuth():
   │   └─ Jika belum login → langsung tendang ke "/login"
   └─ Jika sudah login → tampilkan kerangka:
       ├─ Kiri  : src/components/layout/Sidebar.tsx (menu + emerald orb + badge jumlah data)
       ├─ Atas  : src/components/layout/Navbar.tsx (judul halaman + dropdown profil + setting Owl)
       ├─ Bawah : src/components/layout/Footer.tsx
       ├─ Melayang: src/components/magic/OwlCompanion.tsx (burung hantu + dahan kayu)
       └─ Tengah ({children}): halaman tujuan, misalnya dashboard/page.tsx
  │
  ▼
2. src/app/(protected)/dashboard/page.tsx
   ├─ Panggil apiGet("/books"), apiGet("/authors"), apiGet("/publishers") lewat src/lib/apiClient.ts
   │   (apiClient otomatis menyisipkan header "Authorization: Bearer <token>")
   ├─ Hitung & tampilkan 3 kartu KPI (Total Books, Authors, Publishers)
   ├─ Gambar 3 grafik Chart.js (Bar Publisher, Horizontal Bar Author, Line Era)
   └─ User bisa klik filter "Pensieve Realm Filter" (All Realms / Spellbooks / Master Authors / Houses)
```

---

## Flow 4: CRUD Data — Contoh di Halaman Buku (`/books`)

> **Tips**: Kalau kamu sudah paham alur di `books/page.tsx`, berarti kamu **otomatis paham** `authors/page.tsx` dan `publishers/page.tsx`, karena ketiganya memakai pola yang sama persis!

### A. Menampilkan, Mencari, Filter & Pagination
1. Buka **`src/app/(protected)/books/page.tsx`**.
2. `useEffect` memanggil `loadMasterOptions()` (ambil daftar Author & Publisher untuk dropdown filter) dan `loadBooks()`.
3. `loadBooks()` memanggil `apiGet("/books", { page, per_page, search, author_id, publisher_id, sort_by, sort_order })` di **`src/lib/apiClient.ts`**.
4. Saat user mengetik di kotak pencarian (`Accio`), ada jeda **300ms (debounce)** supaya tidak menembak API di setiap 1 huruf yang diketik.
5. Hasil `res.data` dirender jadi baris tabel, dan `res.meta` dipakai untuk tombol **Prev / Next**.

### B. Tambah (`Inscribe Tome`) atau Edit (`Transfigure`)
1. User klik **Inscribe Tome** atau tombol **Transfigure** (berasal dari **`src/components/ui/SpellActionButtons.tsx`**).
2. State `formOpen` jadi `true` → membuka **`src/components/modals/GrimoireModal.tsx`** *(bisa ditutup dengan klik area gelap backdrop atau tombol `Escape`)*.
3. User klik **Seal Inscription** → `handleSubmit()` berjalan:
   - Validasi dulu lewat `validateForm(bookSchema, form)` di **`src/lib/validation.ts`**.
   - Jika valid, kirim `apiPost("/books", payload)` (untuk tambah) atau `apiPut("/books/{id}", payload)` (untuk edit) lewat **`src/lib/apiClient.ts`**.
   - Jika **sukses**: tutup modal → tampilkan toast sukses → panggil ulang `loadBooks()` → panggil `refreshCatalogCounts()` di **`AuthContext.tsx`** agar angka badge di `Sidebar.tsx` ikut ter-update.
   - Jika **error `422` dari Laravel** (contoh: ISBN duplikat): tampilkan pesan merah di bawah input terkait.

### C. Hapus (`Evanesco`)
1. User klik tombol **Evanesco** pada baris tabel.
2. Membuka modal konfirmasi **`src/components/modals/EvanescoModal.tsx`**.
3. User klik **Cast Evanesco** → `handleConfirmDelete()` memanggil `apiDelete("/books/{id}")`.
4. Jika sukses → tampilkan toast → reload tabel & update badge sidebar.

---

## Flow 5: Saat Terjadi Error Khusus (`409 Conflict` & `401 Unauthorized`)

### A. Menghapus Author / Publisher yang Masih Punya Buku (`409 Conflict`)
1. Di **`src/app/(protected)/authors/page.tsx`** (atau `publishers/page.tsx`), user klik **Evanesco** → **Cast Evanesco**.
2. **`src/lib/apiClient.ts`** mengirim `DELETE /authors/{id}` ke Laravel.
3. Laravel menolak dengan status **`409 Conflict`** + pesan JSON.
4. `apiClient.ts` melempar `ApiError(message, 409)`.
5. Blok `catch` di `authors/page.tsx` menangkapnya → menutup modal → memanggil `showToast(error.message, "error")` → **`ToastContainer.tsx`** menampilkan **Protego Toast merah** berisi pesan asli dari Laravel.

### B. Token JWT Kedaluwarsa / Dicabut (`401 Unauthorized`)
1. Di halaman mana saja, jika **`src/lib/apiClient.ts`** menerima status **`401`** dari Laravel:
2. `apiClient.ts` otomatis menghapus token dari `localStorage` dan memanggil `unauthorizedHandler(message)`.
3. Handler tersebut didaftarkan di **`src/context/AuthContext.tsx`**, yang langsung:
   - Mereset state `user` & `token` menjadi `null`,
   - Memunculkan toast merah berisi pesan dari backend,
   - Mengarahkan user kembali ke `/login`.

---

## Flow 6: Logout (`Mischief Managed (Nox)`)

1. User klik profil **Head Librarian** di pojok kanan atas (**`src/components/layout/Navbar.tsx`**).
2. Di dropdown yang terbuka, user klik **Mischief Managed (Nox)**.
3. Memanggil `logout()` di **`src/context/AuthContext.tsx`**:
   - Mengirim `POST /auth/logout` ke Laravel lewat `apiClient.ts` (untuk mencabut token di server),
   - Menghapus token dari `localStorage`,
   - Mengosongkan state `user` & `catalogCounts`,
   - Memunculkan toast info,
   - Pindah ke `/login`.

---

## Flow 7: Peta Cepat "Kalau Mau Ubah Sesuatu, Buka File Apa?"

Gunakan tabel contekan ini kalau suatu saat kamu mau mengedit fitur tertentu:

| Mau Ubah Apa? | Buka File Ini |
| :--- | :--- |
| Alamat URL Backend API | `.env.local` (contoh format ada di `.env.example`) & `src/lib/apiClient.ts` |
| Aturan validasi input (panjang karakter, format ISBN, tahun, dll.) | `src/lib/validation.ts` |
| Cara kirim request / header Authorization / handling error HTTP | `src/lib/apiClient.ts` |
| Logika Login, Register, Logout, atau cek `/auth/me` | `src/context/AuthContext.tsx` |
| Tampilan halaman Login & Register | `src/app/login/page.tsx` |
| Menu samping kiri (Sidebar) & titik hijau API | `src/components/layout/Sidebar.tsx` |
| Header atas, dropdown profil, & setting ukuran Burung Hantu | `src/components/layout/Navbar.tsx` |
| Grafik & KPI di halaman Dashboard | `src/app/(protected)/dashboard/page.tsx` |
| Tabel & form CRUD Buku / Author / Publisher | `src/app/(protected)/books/page.tsx`, `authors/page.tsx`, `publishers/page.tsx` |
| Daftar 18 istilah di halaman Arcane Lexicon | `src/data/arcaneLexicon.ts` & `src/app/(protected)/lexicon/page.tsx` |
| Tampilan Modal Tambah/Edit atau Modal Hapus | `src/components/modals/GrimoireModal.tsx` & `EvanescoModal.tsx` |
| Animasi Astrolabe, Burung Hantu, atau Kursor Tongkat | `src/components/magic/AstrolabeIntro.tsx`, `OwlCompanion.tsx`, `WandCursorTrail.tsx`, & `src/app/globals.css` |
| Warna tema, font, gaya tombol, atau animasi CSS | `src/app/globals.css` |
| Tampilan kalau aplikasi crash atau halaman 404 | `src/app/error.tsx` & `src/app/not-found.tsx` |

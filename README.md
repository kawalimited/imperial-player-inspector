# IMPERIAL PLAYER INSPECTOR

Website publik untuk server Minecraft **Imperial Hardcore** agar seluruh member dapat memeriksa dan membandingkan **Statistics** serta **Advancements** setiap pemain berdasarkan file JSON asli server, sementara pengelolaan data hanya dapat dilakukan oleh admin.

## Fitur Utama

- **Halaman Publik (Tanpa Login):**
  - Daftar seluruh pemain yang sudah diunggah datanya dengan pencarian nama pemain.
  - Kartu profil pemain dengan jumlah entri statistik, progres advancement, dan waktu pembaruan terakhir.
  - **Halaman Statistik** dengan 9 kategori asli Minecraft (`Killed`, `Killed By`, `Mined`, `Crafted`, `Used`, `Broken`, `Picked Up`, `Dropped`, `Custom Statistics`), pengurutan nilai/ID, dan pencarian sebagian kode (contoh: `mace`, `heavy_core`, `shulker_shell`, `ominous_bottle`).
  - **Halaman Advancements** terpisah antara **Diperoleh (SELESAI)** dan **Belum Diperoleh (BELUM)**, lengkap dengan ID advancement asli, waktu perolehan dari `criteria` (jika tersedia), pencarian ID/nama, serta filter untuk menyertakan atau menyembunyikan `recipes/*`.
- **Panel Admin (`/admin`):**
  - Login menggunakan `ADMIN_PASSWORD` dari environment variables dengan session cookie `HttpOnly` bertanda tangan HMAC-SHA256.
  - Unggah pasangan file **`statistics.json`** dan **`advancements.json`** per pemain agar tidak tertukar.
  - Ganti file pemain (salah satu atau kedua file sekaligus tanpa memutus pasangan).
  - Hapus data pemain secara permanen dari GitHub.
- **Penyimpanan Permanen (Cocok untuk Vercel):**
  - Menggunakan **GitHub Contents API** sehingga seluruh file JSON tetap tersimpan aman meskipun Vercel melakukan redeploy.
  - Token GitHub dan password admin hanya dibaca di sisi server (tidak pernah terekspos ke browser).
- **100% Data Asli:**
  - Tidak ada data palsu. Kode ID Minecraft asli (`minecraft:diamond_sword`, `minecraft:player_kills`, dll.) dan nilainya dipertahankan apa adanya.

## Struktur Folder

```text
imperial-player-inspector/
├── package.json
├── tsconfig.json
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.mjs
├── .env.example
├── .gitignore
├── README.md
└── src/
    ├── app/
    │   ├── layout.tsx
    │   ├── globals.css
    │   ├── page.tsx                        # Daftar pemain publik
    │   ├── players/[slug]/page.tsx         # Profil, statistik, & advancements
    │   ├── admin/page.tsx                  # Panel admin
    │   └── api/
    │       ├── players/route.ts            # GET daftar pemain publik
    │       ├── players/[slug]/route.ts     # GET detail pemain publik
    │       └── admin/
    │           ├── login/route.ts          # POST login admin
    │           ├── logout/route.ts         # POST logout admin
    │           ├── session/route.ts        # GET status sesi admin
    │           └── players/
    │               ├── route.ts            # GET/POST unggah & update pemain
    │               └── [slug]/route.ts     # DELETE hapus pemain
    ├── components/
    │   ├── Navbar.tsx
    │   ├── Footer.tsx
    │   ├── PlayerListClient.tsx
    │   ├── PlayerProfileClient.tsx
    │   └── AdminClient.tsx
    └── lib/
        ├── types.ts
        ├── minecraft.ts                    # Parser JSON asli Minecraft
        ├── auth.ts                         # Session cookie HMAC
        └── github.ts                       # Adaptor GitHub Contents API
```

## Environment Variables

Salin `.env.example` menjadi `.env.local` (untuk lokal) atau masukkan di **Vercel → Project Settings → Environment Variables**:

| Nama Variabel | Wajib | Keterangan |
| :--- | :---: | :--- |
| `ADMIN_PASSWORD` | Ya | Password untuk login ke `/admin`. |
| `AUTH_SECRET` | Disarankan | String acak minimal 32 karakter untuk menandatangani session cookie. |
| `GITHUB_TOKEN` | Ya | GitHub Personal Access Token dengan izin **Contents: Read and write** pada repository data. |
| `GITHUB_REPO` | Ya | Format `username/nama-repo` tempat JSON pemain akan disimpan (contoh: `rizki/imperial-inspector-data`). |
| `GITHUB_BRANCH` | Opsional | Nama branch repository data (default: `main`). |
| `GITHUB_DATA_PATH` | Opsional | Folder penyimpanan di dalam repo data (default: `data`). |

## Cara Menyiapkan Penyimpanan GitHub (Bisa lewat HP)

1. Buka GitHub di browser HP (aktifkan **Situs Desktop** bila perlu).
2. Buat repository baru khusus penyimpanan data, misalnya `imperial-inspector-data` (disarankan **Private**). Centang **Add a README file** agar branch `main` langsung terbentuk.
3. Buka **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
4. Pada **Repository access**, pilih **Only select repositories** lalu pilih `imperial-inspector-data`.
5. Pada **Permissions → Repository permissions**, ubah **Contents** menjadi **Read and write**.
6. Klik **Generate token** lalu salin token tersebut (simpan baik-baik, jangan bagikan ke publik).

Struktur otomatis yang akan dibuat website di dalam repo data:

```text
data/
├── index.json
└── players/
    └── nama-pemain/
        ├── statistics.json
        └── advancements.json
```

## Cara Deploy ke Vercel (Lewat HP atau PC)

1. Ekstrak file `imperial-player-inspector.zip` (di HP bisa memakai ZArchiver / File Manager).
2. Buat repository baru di GitHub untuk kode website, misalnya `imperial-player-inspector`, lalu unggah seluruh isi folder proyek (pastikan `package.json`, `next.config.mjs`, dan folder `src/` berada di root repository).
3. Buka [vercel.com](https://vercel.com), login dengan GitHub, lalu klik **Add New → Project**.
4. Import repository `imperial-player-inspector`.
5. Framework Preset otomatis terdeteksi sebagai **Next.js**.
6. Buka bagian **Environment Variables**, lalu tambahkan `ADMIN_PASSWORD`, `AUTH_SECRET`, `GITHUB_TOKEN`, `GITHUB_REPO`, `GITHUB_BRANCH`, dan `GITHUB_DATA_PATH`.
7. Klik **Deploy** dan tunggu hingga proses build selesai.
8. Buka URL website Vercel Anda, masuk ke `/admin`, login dengan `ADMIN_PASSWORD`, lalu mulai unggah pasangan file `statistics.json` dan `advancements.json` untuk setiap pemain.

## Menjalankan di Lokal (PC / Termux)

```bash
npm install
cp .env.example .env.local
# Isi nilai di .env.local
npm run dev
```

Buka `http://localhost:3000`.

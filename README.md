# Serasa

PWA pembuat pertanyaan obrolan random untuk pasangan, gebetan, teman, dan keluarga. Pertanyaan dibuat AI dengan RAG ringan: bank pertanyaan seed jadi contoh gaya, lalu AI menulis pertanyaan baru sesuai kriteria. Bahasa Indonesia santai ala Gen Z.

**Stack:** Next.js (App Router, tanpa `src/`) · TypeScript · Tailwind CSS v4 · Supabase (Postgres + pgvector) · Gemini (utama) → Groq (cadangan) · pnpm. Semuanya free tier.

## Setup lokal

### 1. Supabase
1. Buat project di <https://supabase.com/dashboard> (free tier).
2. Buka **SQL Editor**, tempel isi `supabase/migrations/0001_init.sql`, lalu **Run**. (Atau `supabase db push` kalau memakai Supabase CLI.)
   - Dimensi vector default **768**. Kalau mau lain, ganti semua `768` di file migration **dan** `EMBEDDING_DIM` di `.env.local` sebelum menjalankannya.
3. Ambil kunci di **Project Settings → API**: `Project URL`, `anon` key, dan `service_role` key.

### 2. API key LLM (gratis)
- **Gemini:** buat key di <https://aistudio.google.com/apikey> → `GEMINI_API_KEY`. Key yang sama dipakai untuk embedding.
- **Groq (cadangan):** buat key di <https://console.groq.com/keys> → `GROQ_API_KEY`.

> Migration `0001`–`0005` dijalankan berurutan: bank pertanyaan, room, hardening room, akun + mode jodoh, batas baris per user + jawaban jodoh terikat ke pertanyaan.

### 3. Env
```bash
cp .env.example .env.local
```
Isi semua nilainya. `.env*` (kecuali `.env.example`) sudah di-ignore git. `SUPABASE_SERVICE_ROLE_KEY` hanya dipakai di server dan script seed; jangan pernah diberi awalan `NEXT_PUBLIC_`.

### 4. Seed
```bash
pnpm install
pnpm seed                                   # data/seed/questions.json (batch 1), upsert
pnpm seed data/seed/questions-batch-2.json  # batch tambahan, hanya menambah
```
- **Struktur file batch:** array JSON berisi `text` (10–300 karakter), `relationship`, `category`, `intensity` (1–5), `tags`. Tiap batch satu file di `data/seed/`; `questions.json` adalah batch 1 dan tidak diubah. Skema ada di `lib/schema.ts` (`seedFileSchema`); entri yang tidak valid menghentikan script dengan daftar kesalahan, tidak diperbaiki diam-diam.
- **Tanpa argumen:** perilaku lama. Validasi, buat embedding, upsert (teks sama di-update).
- **Dengan file:** mode tambah. Entri yang teksnya sudah ada di tabel (dinormalisasi: huruf kecil, tanpa tanda baca) atau yang embedding-nya terlalu mirip dengan bank (`DEDUPE_THRESHOLD`, sama seperti pipeline generate) dilewati dan dicetak di akhir. Idempotent: dijalankan dua kali, kedua kalinya 0 baris baru.
- **Rate limit embedding:** diproses per 10 pertanyaan dengan jeda 1,5 detik, retry dengan backoff untuk 429/5xx. Kalau terhenti, jalankan perintah yang sama lagi; yang sudah masuk dilewati.
- **Tambah batch baru:** buat `data/seed/questions-batch-N.json` dengan skema yang sama, lalu `pnpm seed data/seed/questions-batch-N.json` (`pnpm seed:local ...` untuk database lokal).
- Tanpa `GEMINI_API_KEY`, baris masuk tanpa embedding dan tanpa cek cosine (hanya untuk testing lokal). Jalankan ulang dengan key untuk produksi; baris lama tanpa embedding tidak otomatis diisi di mode tambah, gunakan `pnpm seed` (batch 1) atau hapus barisnya lalu impor ulang.

### 5. Jalankan
```bash
pnpm dev        # http://localhost:3000
pnpm lint && pnpm typecheck && pnpm build
```

## Database lokal untuk testing
Memakai Supabase CLI (Docker). Layanan yang tidak dipakai (Studio, storage, dll.) dimatikan agar ringan.
```bash
pnpm db:start     # pertama kali mengunduh image; migration di supabase/migrations dijalankan otomatis
pnpm db:env       # menulis .env.test.local dari `supabase status` (tidak di-commit)
pnpm seed:local   # isi bank pertanyaan; tanpa GEMINI_API_KEY tersimpan tanpa embedding
pnpm dev:local    # Next dev yang memakai database lokal
pnpm test         # unit + integrasi room (service + Realtime Broadcast sungguhan)
pnpm db:reset     # ulang dari nol; pnpm db:stop untuk mematikan
```
Test integrasi menolak berjalan kalau `NEXT_PUBLIC_SUPABASE_URL` bukan localhost. Tanpa key Gemini, pipeline otomatis jatuh ke bank, jadi alur room tetap bisa dites penuh. Isi `GEMINI_API_KEY` di `.env.test.local` (lalu `pnpm seed:local` lagi) untuk menguji AI sungguhan.

## Akun (Fase 3)
Masuk lewat **magic link email** atau **Google**; tanpa akun semua fitur tetap jalan (favorit tersimpan lokal).
- Favorit disinkronkan ke tabel `favorites` dan riwayat ke `history`; keduanya dilindungi RLS (`user_id = auth.uid()`). Saat pertama masuk, favorit lokal digabung ke akun. Saat keluar, favorit lokal dibersihkan dari perangkat. Halaman `/riwayat` menampilkan favorit + riwayat dan tombol hapus riwayat.
- Sesi disegarkan di `proxy.ts` (Next 16 mengganti `middleware` dengan `proxy`); callback magic link/OAuth di `/auth/callback` (PKCE), tujuan redirect divalidasi (`safeNext`).
- **Setup di dashboard Supabase** (Authentication):
  1. *URL Configuration*: `Site URL` = `https://serasa-kita.my.id`. *Redirect URLs*: `https://serasa-kita.my.id/auth/callback` dan `http://localhost:3000/auth/callback`. Pola `https://serasa-kita.my.id/**` dan `http://localhost:3000/**` juga bekerja (host tetap, jadi aman), tapi yang sempit lebih disarankan.
  2. *Providers → Email*: aktif (magic link). Free tier SMTP bawaan Supabase dibatasi beberapa email/jam; pasang SMTP sendiri kalau mau lebih.
  3. *Providers → Google*: buat OAuth client di Google Cloud Console (redirect URI = `https://<project>.supabase.co/auth/v1/callback`), isi Client ID/Secret di Supabase.
- Produksi: isi `NEXT_PUBLIC_SITE_URL` (mengunci origin redirect auth) dan pakai Redirect URL yang sempit, yaitu `https://serasa-kita.my.id/auth/callback`. Jangan pakai wildcard host/subdomain (mis. `https://*.vercel.app/**`), karena membuka open redirect lewat endpoint verifikasi Supabase.
- Lokal: `supabase/config.jsonc` sudah memuat redirect URL `localhost:3000`. Email lokal tidak dikirim (Mailpit dimatikan), jadi tes memakai user yang dibuat lewat Admin API.

## Room real-time (Fase 2)
- `/room`: bikin room (kriteria dipilih host) atau gabung dengan kode 6 huruf (kode lama 4 huruf yang masih hidup tetap diterima). Maksimal 8 orang, room kedaluwarsa 12 jam.
- Host menekan **Mulai ngobrol**; semua anggota menerima pertanyaan yang sama. **Selesai, lanjut** memindahkan giliran bergantian, **Skip** mengganti pertanyaan tanpa memindahkan giliran. Hanya yang sedang giliran (atau host) yang boleh. Semua anggota bisa kirim reaksi emoji.
- Arsitektur: state room disimpan di tabel `rooms`/`room_members` yang hanya bisa diakses server (RLS aktif tanpa policy, jadi tertutup untuk anon). Setelah tiap perubahan, server menyiarkan state publik lewat Supabase Realtime Broadcast (`room:<KODE>`), tanpa token. Klien subscribe dengan anon key dan mengambil ulang state tiap kali (re)connect. Perubahan memakai optimistic locking (`version`) sehingga dua klik bersamaan tidak saling menimpa.
- Channel `room:<KODE>` bersifat **private**: policy di `realtime.messages` (migration `0003`) hanya mengizinkan anon *menerima*; tanpa policy insert, jadi siaran palsu dari klien ditolak dan hanya server yang bisa menyiarkan (diuji di `tests/rooms.test.ts`). Gabung room lewat RPC atomik `join_room` (kunci baris room, batas 8 anggota tanpa race).
- Batasan yang diketahui: kode 6 huruf (~300 juta kombinasi) adalah satu-satunya rahasia room; rate limit per IP dan per room (in-memory + penyimpan bersama Postgres via `rate_hit`, migration `0007`) mempersulit enumerasi. Kode lama 4 huruf yang masih hidup tetap bisa dipakai sampai kedaluwarsa (12 jam). Teks AI belum disaring sebelum masuk bank bersama (Fase 4). Pastikan port 3000 tidak terbuka publik, hanya nginx (loopback, port 3101).
- **Mode Jodoh** (pilih saat bikin room): semua anggota menjawab pertanyaan secara rahasia (maks 80 karakter), jawaban baru terlihat saat semua sudah menjawab atau host menekan *Buka sekarang*. Jawaban disimpan di server (`answer_room`, atomik, terikat ke `questionId` sehingga jawaban basi ditolak). Siaran Realtime tidak pernah memuat jawaban; anggota mengambilnya lewat `GET /api/rooms/<KODE>` dengan header `x-member-token`. Hanya host yang lanjut ke pertanyaan berikutnya.
- **Kartu twist**: tantangan kecil (jawab sambil berbisik, dll.) muncul tiap pertanyaan ke-4 di room (dipilih deterministik dari kode room + nomor pertanyaan, jadi semua anggota melihat kartu sama), dan lewat tombol *Kartu twist* di mode solo.
- Identitas anggota = token acak per anggota yang disimpan di `localStorage` perangkat. Belum ada akun (Fase 3).
- Hasil AI untuk room tidak memakai teks bebas user, jadi selalu masuk bank bersama seperti biasa.

## Cara kerja `POST /api/generate`
Input (zod): `relationship`, `category?`, `intensity` 1-5, `context?`, `exclude?` (ID pertanyaan yang baru dilihat).

1. Embed kriteria → `match_questions` (filter metadata + cosine) → 5-8 contoh terdekat.
2. `generate()` di `lib/ai/` memanggil LLM: provider utama, lalu fallback.
3. Hasil di-embed dan dicek ke seluruh bank; similarity ≥ `DEDUPE_THRESHOLD` ditolak, retry maksimal 2 kali.
4. Lolos → disimpan ke bank (`source = 'ai'`).
5. Kalau LLM/embedding gagal atau semua percobaan duplikat → ambil acak dari bank (menghindari `exclude`).

Rate limit: `RATE_LIMIT_PER_MINUTE` per IP, in-memory (cukup untuk satu instance).

## Keamanan konten (Fase 4)
Selain instruksi di prompt, `lib/safety.ts` menyaring teks: keluaran LLM (ditolak lalu dicoba ulang/fallback), contoh dari bank, konteks bebas user, nama anggota, dan jawaban jodoh. Daftar kata konservatif (seksual eksplisit, kekerasan/menyakiti diri, narkoba, hinaan kasar), dengan normalisasi leetspeak dan pemisah (`k.o.n.t.o.l`). Ini filter sederhana, bukan moderasi penuh; tambahkan kata di `BLOCKED` dan tes di `tests/unit.test.ts`.

## PWA & cron (Fase 4)
- Favicon (`app/favicon.ico`, PNG 16/32), ikon PNG 192/512/maskable + apple-touch-icon (`public/icons/`), halaman `/privasi` dan `/syarat`, manifest dengan shortcut, halaman `/offline`, tombol *Pasang aplikasi*. Service worker hanya menyimpan halaman publik (`/`, `/room`); `/api`, `/auth`, `/riwayat`, dan `/masuk` tidak pernah di-cache.
- `GET /api/cron` (header `Authorization: Bearer $CRON_SECRET`) memanggil database (menjaga Supabase free tier tidak di-pause) dan menghapus room kedaluwarsa. Tanpa `CRON_SECRET` endpoint nonaktif (503). Jadwal: `.github/workflows/keepalive.yml` (tiap 2 hari), atau cron server. Isi secrets repo `APP_URL` dan `CRON_SECRET`.

## CI/CD & Deploy (domain `serasa-kita.my.id`)

Pola yang sama dengan `kha-porto`: GitHub Actions masuk ke server lewat SSH (`appleboy/ssh-action`), `git pull`, build image **di server**, lalu `docker compose up -d`. Bedanya: ada workflow CI, health check, rollback, dan secret server-only tidak melewati GitHub.

```
push ke main
   ├─ ci.yml      pnpm install → lint → typecheck → build
   └─ deploy.yml  SSH ke server
                    └─ git pull --ff-only
                    └─ deploy/deploy.sh
                         ├─ tag image lama sebagai serasa:previous
                         ├─ docker compose build   (NEXT_PUBLIC_* sebagai build arg)
                         ├─ docker compose up -d   (secret dari .env.production)
                         ├─ tunggu health check /api/health
                         │    └─ gagal → rollback otomatis ke serasa:previous
                         └─ docker image prune -f
nginx (443, certbot) ──► 127.0.0.1:3101 ──► container serasa (port 3000) ──► live
```

`deploy.yml` tidak menunggu `ci.yml` (sama seperti `kha-porto`). Kalau mau deploy hanya setelah CI hijau, aktifkan *branch protection* dengan status check `check` pada PR.

### GitHub Secrets dan Variables (repo Serasa)

Secrets deploy (buat di environment `production`: Settings → Environments → New environment, batasi *Deployment branches* ke `main`). `APP_URL` dan `CRON_SECRET` **bukan** secret environment, lihat tabel berikutnya:

| Nama | Fungsi | Status |
|---|---|---|
| `VM_HOST` | alamat server | sama dengan kha-porto (buat ulang di repo ini) |
| `VM_USERNAME` | user SSH | sama dengan kha-porto |
| `VM_SSH_KEY` | private key SSH | sama dengan kha-porto |
| `VM_PORT` | port SSH | sama dengan kha-porto |
| `SERASA_PROJECT_PATH` | folder aplikasi di server (mis. `/home/<user>/serasa`) | baru (di kha-porto namanya `PROJECT_PATH`) |

Secrets repository untuk `keepalive.yml` (Settings → Secrets and variables → Actions → *Repository secrets*). Workflow itu tidak memakai environment, jadi secret environment tidak terbaca olehnya:

| Nama | Fungsi |
|---|---|
| `APP_URL` | `https://serasa-kita.my.id` |
| `CRON_SECRET` | sama persis dengan `CRON_SECRET` di `.env.production` |

Variables (Settings → Secrets and variables → Actions → Variables). Nilainya publik karena ikut ter-inline ke bundle browser:

| Nama | Isi |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://serasa-kita.my.id` |
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon/publishable key |

Secret server-only (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, dst.) **tidak** dibuat di GitHub. Isinya hanya di `.env.production` di server. Pengecualian: `CRON_SECRET` ada di keduanya (server dan repository secret di atas).

### Setup satu kali di server

1. **User deploy dan SSH key**: pakai user dan key yang sama dengan kha-porto, atau buat pasangan baru (`ssh-keygen -t ed25519`), taruh public key di `~/.ssh/authorized_keys` user itu, dan private key-nya ke secret `VM_SSH_KEY`. User harus ada di grup `docker`.
2. **Folder aplikasi**: `git clone <url-repo> <folder>` (pakai deploy key read-only atau akses yang sama dengan kha-porto), lalu isi `SERASA_PROJECT_PATH` dengan path itu.
3. **`.env.production`**: `cp deploy/env.production.example .env.production`, isi nilainya, `chmod 600 .env.production`. Jangan di-commit.
4. **Docker**: Docker Engine dengan plugin Compose (`docker compose version`). Image dibangun di server, pastikan RAM cukup (swap membantu).
5. **DNS**: A record `serasa-kita.my.id` **dan** `www.serasa-kita.my.id` ke IP server.
6. **nginx**:
   ```bash
   sudo cp deploy/nginx/serasa-kita.my.id.conf /etc/nginx/sites-available/
   sudo ln -s /etc/nginx/sites-available/serasa-kita.my.id.conf /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```
7. **certbot** (setelah DNS menyebar):
   ```bash
   sudo certbot --nginx -d serasa-kita.my.id -d www.serasa-kita.my.id --redirect
   ```
   Certbot menambah blok 443 dan pengalihan http→https. Pembaruan otomatis lewat timer certbot.
8. **Firewall**: buka 80 dan 443 (mis. `ufw allow 80,443/tcp`). Port 3101 hanya di loopback, jangan dibuka. Port aplikasi harus tetap tidak publik karena rate limit per IP membaca `X-Forwarded-For` dari nginx.
9. **Supabase**: terapkan migrasi sampai `0007`, atur Site URL dan Redirect URL (`https://serasa-kita.my.id/auth/callback`) seperti di bagian Akun di atas.
10. Buat secrets dan variables di GitHub (tabel di atas), lalu jalankan deploy pertama.

### Operasi

- **Deploy manual**: tab Actions → *Deploy to VM* → *Run workflow*, atau di server: `cd <folder> && git pull --ff-only && NEXT_PUBLIC_SITE_URL=... NEXT_PUBLIC_SUPABASE_URL=... NEXT_PUBLIC_SUPABASE_ANON_KEY=... bash deploy/deploy.sh`.
- **Log**: `docker logs -f --tail 100 serasa`; status health: `docker inspect --format '{{.State.Health.Status}}' serasa`; cek dari server: `curl -s http://127.0.0.1:3101/api/health`.
- **Rollback**: di server `cd <folder> && bash deploy/rollback.sh` (kembali ke `serasa:previous`, yaitu image sebelum deploy terakhir). Deploy yang gagal health check otomatis rollback. Rollback hanya mengembalikan aplikasi, bukan migrasi database.
- Setelah live, cek `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/opengraph-image`, dan `/api/health`.

## Struktur
```
app/            halaman, layout, manifest, route handlers (app/api/...)
components/     komponen UI
lib/ai/         generate() + Gemini/Groq + embedding
lib/rag/        vector search, fallback bank, simpan hasil
lib/supabase/   client admin / server / browser
supabase/migrations/   SQL
data/seed/      pertanyaan seed
scripts/        seed
public/         ikon & service worker
```

## Keputusan yang diambil sendiri
- LLM dan embedding dipanggil lewat `fetch` REST, tanpa SDK, supaya dependensi minimal.
- Ikon PWA berupa SVG (placeholder). Chrome mau meng-install-nya, tapi ganti dengan PNG 192/512 sebelum rilis supaya iOS/Android lama juga dapat ikon.
- Dark mode mengikuti pengaturan sistem (`prefers-color-scheme`), belum ada toggle.
- Favorit disimpan di `localStorage` dan, kalau sudah masuk, disinkronkan ke akun. Favorit/riwayat menyimpan salinan teks pertanyaan, jadi hasil dengan "mood" bebas (yang tidak masuk bank bersama) tetap bisa disimpan.
- Pertanyaan AI selalu mendapat `category` konkret; kalau user memilih "Acak", kategori dipilih acak di server.
- `relationship = 'umum'` ikut dianggap cocok untuk semua relationship saat mencari contoh dan fallback.
- `/api/generate` memakai service role; tabel `questions` hanya bisa ditulis server. Rute akun memakai sesi user sehingga RLS yang menegakkan kepemilikan data.

## Roadmap
- ~~**Fase 2:** room real-time~~ (selesai)
- ~~**Fase 3:** Auth, riwayat & favorit tersinkron, mode "jodoh"~~ (selesai)
- ~~**Fase 4:** kartu twist, filter keamanan tambahan, polish PWA, cron ping~~ (selesai)

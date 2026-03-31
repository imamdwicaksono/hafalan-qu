# Hafalan Quranku

Aplikasi web sederhana untuk mencatat progres hafalan Al-Quran. Stack yang dipakai:

- Next.js App Router
- Supabase untuk database
- Supabase Auth untuk magic link login
- Siap deploy ke Vercel

## Fitur

- Input hafalan berdasarkan surat dan rentang ayat
- Status hafalan untuk setoran selesai atau murajaah
- Ringkasan total catatan, target baru, dan progres murajaah
- Login per user
- Data tersimpan di Supabase dan terisolasi per akun
- Data ayat Qur'an dibaca dari database lebih dulu, lalu otomatis disinkronkan per surat saat pertama kali dibutuhkan

## Menjalankan lokal

1. Install dependency:

```bash
npm install
```

1. Copy env:

```bash
cp .env.example .env.local
```

1. Isi:

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

`SUPABASE_SERVICE_ROLE_KEY` dipakai server untuk menyimpan cache ayat Qur'an ke database. Simpan variabel ini hanya di server dan jangan pernah diekspos ke client.

1. Jalankan SQL di `supabase/schema.sql` melalui Supabase SQL Editor.

1. Di Supabase Dashboard, aktifkan provider email di menu Authentication.

1. Tambahkan redirect URL:

- `http://localhost:3000/auth/callback`
- `https://domain-anda.vercel.app/auth/callback`

1. Start app:

```bash
npm run dev
```

## Kustom Email Login

Teks email login yang dikirim ke pengguna tidak diatur dari komponen React di repo ini. Email tersebut dikirim oleh layanan Auth, jadi pengubahannya dilakukan di dashboard proyek Anda.

Template siap tempel ada di [docs/auth-email-templates.md](docs/auth-email-templates.md).

Yang perlu diubah agar email tidak menampilkan nama Supabase:

1. Buka `Authentication -> Email Templates`.
1. Pilih template `Magic Link`.
1. Ubah subject email.
1. Ganti isi HTML email dengan branding aplikasi Anda sendiri.
1. Gunakan variabel bawaan seperti `{{ .ConfirmationURL }}`, `{{ .SiteURL }}`, `{{ .RedirectTo }}`, dan `{{ .Token }}` bila diperlukan.

Contoh isi template `Magic Link` yang lebih netral:

```html
<h2>Masuk ke Hafalan Quranku</h2>
<p>Klik tombol di bawah ini untuk masuk ke akun Anda.</p>
<p>
   <a href="{{ .ConfirmationURL }}">Masuk Sekarang</a>
</p>
<p>Jika Anda tidak meminta tautan ini, abaikan email ini.</p>
```

Agar nama pengirim dan alamat email pengirim juga tidak memakai identitas bawaan, aktifkan SMTP sendiri di `Authentication -> SMTP Settings`.

Nilai penting yang biasanya diisi:

- `smtp_sender_name`: nama aplikasi Anda, misalnya `Hafalan Quranku`
- `smtp_admin_email`: alamat pengirim, misalnya `no-reply@domainanda.com`
- `smtp_host`, `smtp_port`, `smtp_user`, `smtp_pass`: dari layanan email Anda

Jika masih memakai SMTP bawaan, tampilan dan identitas pengirim akan tetap sangat bergantung pada pengaturan bawaan proyek Auth. Untuk hasil yang benar-benar custom, gunakan SMTP sendiri.

## Deploy ke Vercel

1. Push repo ke GitHub/GitLab/Bitbucket.
1. Import project ke Vercel.
1. Tambahkan environment variables yang sama:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL`
1. Isi `NEXT_PUBLIC_SITE_URL` dengan URL production Vercel Anda.
1. Pastikan redirect URL production sudah ditambahkan di Supabase Auth.
1. Deploy.

## Catatan keamanan

Schema sekarang memakai Supabase Auth dan RLS agar setiap user hanya bisa mengakses datanya sendiri.

# Template Email Auth

File ini berisi template email yang siap dipakai untuk mengganti email bawaan Auth agar tampil dengan identitas aplikasi Anda.

## Saran Branding

- Nama pengirim: `Hafalan Quranku`
- Email pengirim: `no-reply@domainanda.com`
- Gaya bahasa: singkat, jelas, tanpa istilah teknis

## Magic Link

Subject yang disarankan:

```text
Masuk ke Hafalan Quranku
```

Template HTML:

```html
<h2>Masuk ke Hafalan Quranku</h2>
<p>Assalamu'alaikum,</p>
<p>Klik tombol di bawah ini untuk masuk ke akun Anda.</p>
<p>
  <a href="{{ .ConfirmationURL }}">Masuk Sekarang</a>
</p>
<p>Tautan ini hanya digunakan untuk masuk ke akun Anda.</p>
<p>Jika Anda tidak meminta email ini, abaikan saja pesan ini.</p>
```

## Konfirmasi Email

Subject yang disarankan:

```text
Konfirmasi email Anda
```

Template HTML:

```html
<h2>Konfirmasi Email</h2>
<p>Assalamu'alaikum,</p>
<p>Silakan konfirmasi alamat email Anda untuk melanjutkan penggunaan aplikasi.</p>
<p>
  <a href="{{ .ConfirmationURL }}">Konfirmasi Email</a>
</p>
<p>Jika Anda tidak melakukan permintaan ini, abaikan email ini.</p>
```

## Reset Password

Subject yang disarankan:

```text
Atur ulang kata sandi Anda
```

Template HTML:

```html
<h2>Atur Ulang Kata Sandi</h2>
<p>Assalamu'alaikum,</p>
<p>Kami menerima permintaan untuk mengatur ulang kata sandi akun Anda.</p>
<p>
  <a href="{{ .ConfirmationURL }}">Atur Ulang Kata Sandi</a>
</p>
<p>Jika Anda tidak meminta perubahan ini, abaikan email ini.</p>
```

## OTP Login

Jika Anda ingin memakai kode sekali pakai, gunakan variabel `{{ .Token }}`.

Subject yang disarankan:

```text
Kode masuk Anda
```

Template HTML:

```html
<h2>Kode Masuk</h2>
<p>Assalamu'alaikum,</p>
<p>Gunakan kode berikut untuk masuk ke akun Anda:</p>
<p><strong>{{ .Token }}</strong></p>
<p>Jangan bagikan kode ini kepada siapa pun.</p>
```

## Variabel Template yang Umum Dipakai

- `{{ .ConfirmationURL }}` untuk tautan aksi utama
- `{{ .Token }}` untuk kode OTP
- `{{ .SiteURL }}` untuk alamat situs utama
- `{{ .RedirectTo }}` untuk tujuan redirect setelah klik

## Tempat Mengubahnya

1. Buka `Authentication -> Email Templates` di dashboard proyek Anda.
1. Pilih template yang ingin diubah.
1. Ganti subject dan isi email dengan salah satu template di file ini.
1. Simpan perubahan lalu kirim email uji coba.

## Catatan

- Template email ini hanya mengubah isi pesan.
- Nama pengirim dan alamat pengirim tetap perlu diatur di `Authentication -> SMTP Settings`.
- Jika Anda masih memakai SMTP bawaan, sebagian identitas pengirim bisa tetap terasa generik.

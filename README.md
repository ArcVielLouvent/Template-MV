# Template Video Musik Orkestra Sinematik (Remotion + GitHub Actions)

Video 1080p / 30 fps untuk channel musik orkestra sinematik. Seluruh pengaturan dibaca dari satu file: **`config.json`**.

Visual yang dihasilkan:

- Background gambar cover dengan slow zoom-in halus (100% ke 106%)
- Overlay partikel debu cahaya transparan
- Judul serif elegan (Cormorant Garamond) di kiri bawah, lengkap dengan subjudul/label
- Phase Timeline tipis di bawah layar yang menyorot fase aktif
- Waveform minimalis tipis yang sinkron dengan audio
- Teks micro-lore di kanan bawah dengan timestamp muncul/hilang

## Struktur

```
config.json                  <- satu-satunya file yang perlu Anda ubah
public/
  cover.jpg                  <- gambar cover Anda
  audio.mp3                  <- audio Anda
src/                         <- komponen visual (tidak perlu disentuh)
scripts/validate.ts          <- pemeriksa config + aset
.github/workflows/render.yml <- render otomatis di GitHub Actions
```

## Cara pakai

1. **Upload aset** ke folder `public/`:
   - gambar cover, misalnya `public/cover.jpg` (disarankan 1920x1080 atau lebih besar, rasio 16:9)
   - file audio, misalnya `public/audio.mp3` (`.wav`, `.m4a`, `.flac` juga bisa)
2. **Edit `config.json`**: judul, subjudul, daftar fase, dan micro-lore. Kalau nama file aset Anda berbeda, ubah `assets.cover` dan `assets.audio`.
3. **Push ke GitHub**, lalu buka tab **Actions** > **Render Music Video** > **Run workflow**. Hasilnya muncul sebagai artifact (`video.mp4` dan gambar pratinjau) yang bisa diunduh.

Workflow juga berjalan otomatis setiap ada push ke `main` yang mengubah `config.json`, `public/`, atau `src/`.

Durasi video mengikuti durasi file audio secara otomatis.

## Referensi `config.json`

| Bagian | Isi |
| --- | --- |
| `video.fps`, `width`, `height` | Default 30 / 1920 / 1080 |
| `video.durationInSeconds` | `null` = ikuti audio. Isi angka untuk memotong video lebih pendek dari audio |
| `video.fadeInSeconds`, `fadeOutSeconds` | Fade dari/ke hitam (gambar dan volume) |
| `assets.cover`, `assets.audio` | Nama file di folder `public/` |
| `title` | Judul (ukuran font menyesuaikan otomatis untuk judul panjang) |
| `subtitle` | Subjudul/label di atas judul. Kosongkan `""` untuk menyembunyikan |
| `phases` | Daftar fase: `{ "time": "MM:SS", "name": "..." }` |
| `microLore` | Daftar teks: `{ "start": "MM:SS", "end": "MM:SS", "text": "..." }` |
| `style.accentColor`, `textColor` | Warna aksen (garis, label, waveform) dan warna teks |
| `style.zoomFrom`, `zoomTo` | Skala zoom awal dan akhir (default 1 dan 1.06) |
| `style.particleCount`, `particleOpacity` | Jumlah dan kekuatan partikel debu |
| `style.darkness` | Seberapa gelap peredam gambar (0 sampai 1) |
| `style.waveformOpacity` | Ketebalan visual waveform (0 sampai 1) |

### Aturan fase dan micro-lore

- Format waktu `MM:SS` (juga diterima `H:MM:SS`). Contoh: `"03:25"`.
- Fase harus berurutan menaik. Fase pertama sebaiknya `"00:00"`.
- Fase berakhir tepat saat fase berikutnya dimulai; fase terakhir berakhir di akhir video.
- Lebar segmen di timeline sebanding dengan durasi tiap fase.
- Fase atau micro-lore yang berada di luar durasi video dilewati dan memunculkan peringatan.
- Dua micro-lore yang tumpang tindih akan memunculkan peringatan; beri jeda agar tampil bersih.

Kesalahan format timestamp menghentikan render dengan pesan yang menyebut baris mana yang salah.

## Pratinjau dan render lokal (opsional)

```bash
npm install
npm start          # buka Remotion Studio, perubahan config.json langsung terlihat
npm run validate   # cek aset, timestamp, dan durasi
npm run still      # simpan satu frame pratinjau ke out/preview.png
npm run render     # render penuh ke out/video.mp4
```

Butuh Node.js 20 atau lebih baru. Font Cormorant Garamond diunduh dari Google Fonts saat render, jadi mesin perlu akses internet (runner GitHub Actions sudah punya).

## Catatan

- Render video panjang (10+ menit) di runner GitHub gratis bisa memakan waktu cukup lama karena hanya 2 core. Batas waktu job diatur 6 jam di workflow.
- File di atas 100 MB tidak bisa di-push biasa ke GitHub. Untuk audio atau cover yang besar, gunakan [Git LFS](https://git-lfs.com); workflow sudah mengaktifkan `lfs: true`.
- Opsi **publish_release** pada workflow juga mengunggah hasil ke GitHub Release, berguna bila artifact kedaluwarsa (retensi 14 hari).
- Pastikan Anda memiliki hak atas gambar dan audio yang dipakai.

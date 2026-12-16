# XS-Pedia Comic Theme for Pterodactyl — v1.4.6

Tema Pterodactyl bergaya komik dengan warna biru sebagai default, 7 pilihan warna, opsi gradasi, menu server ringkas di pojok kiri, background foto untuk halaman login/daftar server/halaman server, dan logo login yang dapat diganti.

## Target versi

- **Pterodactyl Panel 1.15.3**: target utama dan jalur fitur lengkap. Installer memuat `theme.css` serta `theme.js` melalui layout client dan admin.
- **Pterodactyl Panel 2.x**: installer mengenali sistem tema native, tetapi customizer foto/logo berbasis browser ini ditujukan untuk layout 1.x dan tidak dipasang pada jalur native 2.x.

Tema tidak menggunakan Blueprint.

## Install langsung via GitHub Raw

Upload seluruh isi ZIP ke root repository GitHub **RyuuXiaoo/installll** pada branch `main`. Nama repository `installll` memiliki empat huruf `l` di bagian akhir.

File berikut harus berada langsung di root repository:

```text
install.sh
uninstall.sh
theme.css
theme.js
README.md
theme-v2/theme.json
theme-v2/tokens.css
```

Jalankan di VPS:

```bash
bash <(curl -fsSL https://raw.githubusercontent.com/RyuuXiaoo/installll/refs/heads/main/install.sh)
```

Default lokasi panel adalah `/var/www/pterodactyl`. Untuk lokasi berbeda:

```bash
PANEL_DIR=/path/ke/pterodactyl bash <(curl -fsSL https://raw.githubusercontent.com/RyuuXiaoo/installll/refs/heads/main/install.sh)
```

Jalankan sebagai user yang memiliki izin menulis ke folder panel (umumnya `root`). Installer membutuhkan `curl`, PHP CLI, dan Python 3.

## Fitur v1.4.6

### Perbaikan v1.4.6

- Selector file manager disesuaikan dengan class CSS module asli Pterodactyl (`file_row`), sehingga tiap file/folder tampil sebagai kartu komik terpisah.
- Nama file, metadata, breadcrumb, dan kontrol dibuat lebih tebal serta memiliki kontras lebih tinggi di atas custom wallpaper.
- Breadcrumb dan action bar dibuat sebagai panel terang agar tetap terbaca tanpa menghapus atau mengganti custom background.
- Navbar client diperkuat dengan outline, pola titik, dan warna teks yang lebih jelas.
- Parent daftar file kini dideteksi dengan menelusuri ancestor DOM bertingkat, sehingga bingkai komik besar membungkus seluruh daftar file/folder (bukan hanya breadcrumb `/home/container`).
- Setiap baris file/folder memakai outline tebal, bayangan offset, aksen sisi kiri, pola titik, dan teks/icon berkontras tinggi seperti kartu server.
- Deteksi navigasi server juga mencakup container `div`, sehingga navigasi tab bawaan dapat diganti oleh tombol menu server komik ketika markup panel memakai pembungkus non-`nav`.

### Navigasi server

- Tombol garis tiga di kiri atas area server membuka sidebar menu: Console, Files, Databases, Schedules, Users, Backups, Network, Startup, Settings, dan Activity.
- Halaman yang sedang dibuka ditandai dengan warna aksen. Sidebar tertutup saat klik item, klik di luar, atau tombol Escape.
- Tab asli Pterodactyl tetap dipakai di belakang layar, sehingga perpindahan halaman tetap ditangani router Pterodactyl.

### File manager dan upload

- Tema hanya menata tampilan tombol **Upload** bawaan Pterodactyl dan memastikan kontrol itu terlihat pada route Files.
- Handler upload, input file tersembunyi, API signed-upload URL, izin file, dan proses upload asli Pterodactyl tidak diganti atau ditulis ulang.
- Skrip navigasi tidak lagi menerapkan layout flex/overflow ke parent besar yang berpotensi mencakup toolbar File Manager.

### Perubahan v1.4.2

- Menu admin dan menu server memakai scroll native, tanpa smooth-scroll sehingga tidak lagi nyangkut di tengah.
- Scrollbar sidebar admin dibuat tipis dan lebih pendek, serta item menu dibuat lebih longgar.
- Tombol yang teksnya tidak terlihat sekarang dicek kontrasnya dan diperbaiki otomatis.
- Label dan teks di panel abu-abu dibuat gelap agar terbaca.
- Logo login sekarang berada di dalam kartu login (tidak lagi keluar kotak) dan tampil sebagai stiker komik.
- Admin → **Link WhatsApp**: isi nomor, maka judul/logo di navbar atas membuka chat WhatsApp. Kosongkan nomor untuk kembali ke Pterodactyl.

### Background dan logo

- Background foto ditampilkan pada halaman login, daftar server, dan halaman di dalam server.
- Upload logo/icon melalui Admin → **Background & Theme**. Logo ditampilkan di atas form login dan digunakan sebagai favicon.
- Format foto dan logo: JPG, PNG, WEBP. Background maksimal 8 MB; logo maksimal 3 MB. Gambar dikompres di browser sebelum disimpan.
- Background, logo, dan warna diterapkan kembali saat berpindah halaman di browser/perangkat yang sama.

### Warna

- 7 preset: Biru (default), Ungu, Merah, Hijau, Oranye, Pink, dan Cyan.
- Toggle gradasi.
- Pilihan warna mengikuti navbar admin, sidebar admin, menu server, tombol utama, dan tombol upload.

### Tampilan komik

- Kartu server, statistik, grafik, console frame, tombol, dan menu tetap memakai outline dan shadow komik.
- Area terminal tetap gelap agar teks console tetap terbaca.

## Penyimpanan preferensi

Foto, logo, dan warna disimpan pada `localStorage` browser admin yang melakukan pengaturan. Preferensi berlaku di origin panel yang sama ketika login, membuka daftar server, atau masuk ke server dari browser yang sama. **Pengaturan tidak tersinkron otomatis ke browser/perangkat lain atau semua akun pengguna.** Paket ini tidak menambahkan route, controller, tabel database, maupun endpoint backend.

## Update dari versi sebelumnya

Upload dan replace file repository dengan isi ZIP versi 1.4.6, lalu jalankan kembali perintah Raw install. Installer mengganti asset tema dan cache version menjadi `1.4.6`. Backup awal versi yang terpasang tetap dipertahankan.

## Uninstall

Simpan `uninstall.sh` di VPS lalu jalankan:

```bash
PANEL_DIR=/var/www/pterodactyl bash /path/ke/uninstall.sh
```

Backup awal dibuat pada:

```text
/var/www/pterodactyl/.xs-pedia-comic-backup
```

Uninstall menghapus marker tema dari layout dan memulihkan asset/layout asli yang tersimpan dalam backup.

## File yang disentuh pada Pterodactyl 1.x

- `resources/views/templates/wrapper.blade.php` — menyertakan CSS dan JS client/auth.
- `resources/views/layouts/admin.blade.php` — menyertakan CSS dan JS admin.
- `public/themes/xs-pedia-comic/theme.css` — stylesheet tema.
- `public/themes/xs-pedia-comic/theme.js` — customizer dan menu runtime.

Tidak ada perubahan pada PHP controller, route, database, API, proses login, session, permission, upload handler, atau React build. Tidak memerlukan Node.js, Yarn, Blueprint, maupun rebuild frontend.

## Pemeriksaan paket

Paket diuji dengan `bash -n`, `node --check`, pemeriksaan CSS dasar, pencarian selector navigasi/upload, serta simulasi install/update/uninstall pada layout Blade tiruan Pterodactyl 1.x. Tema belum diuji langsung pada VPS produksi. Fork atau custom build mungkin mempunyai struktur DOM berbeda; lakukan backup VPS sebelum instalasi.

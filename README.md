# XS-Pedia Comic Theme for Pterodactyl — v1.2.0

Tema Pterodactyl bergaya komik dengan warna biru sebagai default, 7 pilihan warna, opsi gradasi, navigasi server ringkas, dan latar server yang dapat dipilih sendiri.

## Target versi

- **Pterodactyl Panel 1.15.3**: jalur utama dan target fitur lengkap. Installer memuat `theme.css` serta `theme.js` melalui layout client dan admin.
- **Pterodactyl Panel 2.x**: installer tetap mengenali sistem tema native, tetapi customizer foto berbasis browser ini ditujukan untuk layout 1.x dan tidak dipasang pada jalur native 2.x.

Tema tidak menggunakan Blueprint.

## Install langsung via GitHub Raw

Upload seluruh isi ZIP ke root repository GitHub **RyuuXiaoo/installll** pada branch `main`. Nama repository menggunakan `installll` (empat huruf `l` di akhir rangkaian `install`) sesuai permintaan.

Pastikan file-file berikut berada langsung di root repository:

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
bash <(curl -s https://raw.githubusercontent.com/RyuuXiaoo/installll/refs/heads/main/install.sh)
```

Default lokasi panel adalah `/var/www/pterodactyl`. Untuk lokasi berbeda:

```bash
PANEL_DIR=/path/ke/pterodactyl bash <(curl -fsSL https://raw.githubusercontent.com/RyuuXiaoo/installll/refs/heads/main/install.sh)
```

Jalankan sebagai user yang memiliki izin menulis ke folder panel (umumnya `root`). Installer membutuhkan `curl`, PHP CLI, dan Python 3.

## Fitur v1.2.0

### Navigasi server

- Tab Console, Files, Databases, Schedules, Users, Backups, Network, Startup, Settings, dan Activity dibuat ringkas, rata kiri, dan dapat digeser horizontal.
- Ukuran tombol navigasi diperkecil agar tidak memenuhi layar HP.
- Scroll horizontal memakai momentum scrolling di perangkat sentuh dan smooth scrolling.
- Tab aktif tetap diberi penanda warna utama.

### Tampilan halaman server

- Kartu statistik Address, Uptime, CPU Load, Memory, Disk, dan Network diberi border serta shadow komik.
- Kartu grafik CPU/Memory diberi panel komik.
- Terminal tetap gelap agar teks console mudah dibaca, tetapi bingkai console dibuat bergaya komik.
- Input dan tombol server mendapat outline/focus yang konsisten.

### Menu admin Comic Theme

Menu **Background & Theme** otomatis ditambahkan pada sidebar admin Pterodactyl 1.x. Di dalamnya tersedia:

- 7 warna dasar: Biru (default), Ungu, Merah, Hijau, Oranye, Pink, dan Cyan.
- Toggle untuk mengaktifkan atau menonaktifkan gradasi.
- Upload background foto JPG, PNG, WEBP, atau GIF (maksimal 8 MB); gambar diperkecil hingga maksimal 1920 px dan disimpan sebagai JPEG agar lebih hemat ruang.
- Simpan tampilan dan hapus background.

### Catatan penyimpanan foto dan warna

Pengaturan foto dan warna disimpan di `localStorage` browser/perangkat yang digunakan admin untuk mengaturnya. Preferensi akan tetap ada saat pindah halaman, membuka halaman server, atau membuka ulang browser yang sama. Pengaturan **belum tersinkron ke browser/perangkat pengguna lain** karena paket ini tidak menambahkan API backend atau tabel database. Ini disengaja agar installer tidak perlu mengubah route, controller, database, session, atau sistem autentikasi panel.

## Cara update dari versi sebelumnya

Upload dan replace file repository dengan isi versi 1.2.0, lalu jalankan kembali perintah Raw install di atas. Installer akan memperbarui stylesheet dan runtime JS, serta mengganti cache version menjadi `1.2.0`.

## Uninstall

Simpan `uninstall.sh` di VPS lalu jalankan:

```bash
PANEL_DIR=/var/www/pterodactyl bash /path/ke/uninstall.sh
```

Installer membuat backup layout Blade dan asset tema awal di:

```text
/var/www/pterodactyl/.xs-pedia-comic-backup
```

Uninstall menghapus marker tema dari layout dan memulihkan asset tema yang sebelumnya ada.

## File yang disentuh pada Pterodactyl 1.x

- `resources/views/templates/wrapper.blade.php` — menyertakan CSS dan JS untuk halaman client.
- `resources/views/layouts/admin.blade.php` — menyertakan CSS dan JS untuk admin.
- `public/themes/xs-pedia-comic/theme.css` — stylesheet.
- `public/themes/xs-pedia-comic/theme.js` — pengaturan warna/background dan styling navigasi runtime.

Tidak ada perubahan pada PHP controller, route, database, API, proses login, session, permission, ataupun React build. Tidak memerlukan Node.js, Yarn, Blueprint, atau rebuild frontend.

## Pemeriksaan

Paket diperiksa dengan `bash -n`, `node --check`, parsing CSS dasar, serta simulasi install/update/uninstall pada layout Blade tiruan Pterodactyl 1.x. Tetap lakukan backup VPS sebelum pemasangan pada server produksi; tampilan fork atau custom build mungkin memiliki struktur DOM berbeda.

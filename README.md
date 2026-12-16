# XS-Pedia Comic Theme for Pterodactyl

Tema Pterodactyl bergaya komik dengan palet biru, kuning, oranye, latar dotted/halftone, outline gelap, serta bayangan tebal pada tombol dan kartu. Versi 1.1.0 merapikan jarak sidebar AdminLTE, memperbaiki ukuran sidebar di HP, mencegah tombol dashboard terpotong, dan memberi kartu server client tampilan komik baru.

## Target versi

- **Pterodactyl Panel 1.15.3**: didukung melalui stylesheet CSS yang dimuat dari layout client dan admin.
- **Pterodactyl Panel 2.x**: installer mendeteksi perintah tema native `p:theme:apply` dan memasang tema melalui sistem bawaan Pterodactyl.
- Untuk versi 1.x lain, installer memeriksa keberadaan layout yang diperlukan. Jika struktur file berbeda, proses dihentikan tanpa mengedit file.

## Install langsung dari GitHub Raw

Upload seluruh isi folder repository ini ke branch `main` pada repository GitHub **RyuuXiaoo/installl**. Pastikan `install.sh`, `theme.css`, `theme-v2/theme.json`, dan `theme-v2/tokens.css` berada di lokasi seperti struktur repository di bawah.

Perintah yang diminta:

```bash
bash <(curl -s https://raw.githubusercontent.com/RyuuXiaoo/installl/refs/heads/main/install.sh)
```

Default lokasi panel adalah `/var/www/pterodactyl`. Untuk lokasi lain:

```bash
PANEL_DIR=/path/ke/pterodactyl bash <(curl -fsSL https://raw.githubusercontent.com/RyuuXiaoo/installl/refs/heads/main/install.sh)
```

Jalankan sebagai user yang memiliki izin menulis ke direktori panel (biasanya `root`).

## Uninstall

Setelah repository di-clone atau file `uninstall.sh` tersedia di server:

```bash
cd /var/www/pterodactyl
bash /path/ke/uninstall.sh
```

Untuk direktori panel non-default:

```bash
PANEL_DIR=/path/ke/pterodactyl bash /path/ke/uninstall.sh
```

Backup instalasi disimpan di `.xs-pedia-comic-backup` di root panel dan tidak dihapus saat uninstall.

## Cara kerja dan batasan

### Pterodactyl 1.15.3

Installer menyalin `theme.css` ke `public/themes/xs-pedia-comic/`, lalu menambahkan satu tag `<link>` bertanda khusus ke:

- `resources/views/templates/wrapper.blade.php` — halaman login, dashboard pengguna, dan halaman server yang memakai wrapper client.
- `resources/views/layouts/admin.blade.php` — halaman admin legacy.

Installer tidak mengubah PHP controller, route, database, proses login, session, API, React source, maupun file build. Tidak memerlukan Blueprint, Node.js, Yarn, atau rebuild frontend. Cache Blade dibersihkan setelah pemasangan.

### Pterodactyl 2.x

Installer menggunakan sistem tema bawaan Pterodactyl (`themes/` dan `php artisan p:theme:apply`), bukan Blueprint.

### Pembaruan Panel

Pembaruan Panel dapat menimpa layout Blade pada seri 1.x. Jika setelah update tema hilang, jalankan ulang `install.sh`. File backup awal tetap berada di `.xs-pedia-comic-backup`.

### Catatan

Tema ini hanya mengubah tampilan. Tidak mengubah fitur, permission, sistem autentikasi, atau konfigurasi server. Efek visual bisa sedikit berbeda pada fork/custom build yang memakai struktur frontend berbeda. Installer memvalidasi file layout sebelum melakukan patch; tetap disarankan membuat backup VPS sebelum memasang modifikasi pihak ketiga.

## Struktur repository

```text
.
├── install.sh
├── uninstall.sh
├── theme.css
├── README.md
└── theme-v2/
    ├── theme.json
    └── tokens.css
```


## Perubahan versi 1.1.0

- Lebar sidebar admin dibuat konsisten (250px desktop, maksimum 280px di HP).
- Menu admin mendapat jarak antar-item dan padding kategori yang lebih lega.
- Konten admin, tombol dashboard, dan grid kolom dibuat lebih fleksibel agar tidak saling menimpa atau memotong teks.
- Kartu server client (`/server/...`) mendapat border komik, aksen warna, shadow offset, serta state hover/focus yang lebih jelas.
- Installer memperbarui query versi CSS pada marker yang sudah terpasang agar browser tidak memakai cache tema lama.

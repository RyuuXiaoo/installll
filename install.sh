#!/usr/bin/env bash
set -Eeuo pipefail

THEME_NAME="XS-Pedia Comic"
THEME_ID="xs-pedia-comic"
THEME_VERSION="1.1.0"
RAW_BASE="${RAW_BASE:-https://raw.githubusercontent.com/RyuuXiaoo/installll/refs/heads/main}"

say()  { printf '\033[1;36m[XS-PEDIA]\033[0m %s\n' "$*"; }
ok()   { printf '\033[1;32m[  OK  ]\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[WARN ]\033[0m %s\n' "$*" >&2; }
die()  { printf '\033[1;31m[ERROR]\033[0m %s\n' "$*" >&2; exit 1; }

if ! command -v curl >/dev/null 2>&1; then die "curl belum terpasang."; fi
if ! command -v php >/dev/null 2>&1; then die "PHP CLI tidak ditemukan."; fi
if ! command -v python3 >/dev/null 2>&1; then die "python3 tidak ditemukan; dibutuhkan untuk menyisipkan stylesheet secara aman."; fi

if [[ -n "${PANEL_DIR:-}" ]]; then
    :
elif [[ -f "$PWD/artisan" ]]; then
    PANEL_DIR="$PWD"
else
    PANEL_DIR="/var/www/pterodactyl"
fi
PANEL_DIR="$(cd "$PANEL_DIR" 2>/dev/null && pwd)" || die "Direktori panel tidak ditemukan. Jalankan dengan PANEL_DIR=/path/pterodactyl."
[[ -f "$PANEL_DIR/artisan" ]] || die "File artisan tidak ditemukan di $PANEL_DIR. Pastikan PANEL_DIR mengarah ke root Pterodactyl."

BACKUP_DIR="$PANEL_DIR/.xs-pedia-comic-backup"
mkdir -p "$BACKUP_DIR"

fetch_file() {
    local remote_path="$1" destination="$2"
    mkdir -p "$(dirname "$destination")"
    curl --fail --silent --show-error --location \
        --retry 3 --retry-delay 2 \
        "$RAW_BASE/$remote_path" -o "$destination" \
        || die "Gagal mengunduh $remote_path dari GitHub Raw. Pastikan file sudah di-upload ke repository." 
    [[ -s "$destination" ]] || die "File unduhan kosong: $remote_path"
}

clear_views() {
    if (cd "$PANEL_DIR" && php artisan view:clear >/dev/null 2>&1); then
        ok "Cache Blade dibersihkan."
    else
        warn "Cache Blade tidak dapat dibersihkan otomatis. Jalankan: cd $PANEL_DIR && php artisan view:clear"
    fi
}

install_v1() {
    local wrapper="$PANEL_DIR/resources/views/templates/wrapper.blade.php"
    local admin="$PANEL_DIR/resources/views/layouts/admin.blade.php"
    local theme_dir="$PANEL_DIR/public/themes/$THEME_ID"
    local backup_v1="$BACKUP_DIR/v1"

    [[ -f "$wrapper" ]] || die "Layout client tidak ditemukan: resources/views/templates/wrapper.blade.php. Panel ini bukan struktur Pterodactyl 1.x yang didukung."
    [[ -f "$admin" ]] || die "Layout admin tidak ditemukan: resources/views/layouts/admin.blade.php. Panel ini bukan struktur Pterodactyl 1.x yang didukung."

    mkdir -p "$backup_v1/templates" "$backup_v1/layouts" "$backup_v1/public"
    [[ -f "$backup_v1/templates/wrapper.blade.php" ]] || cp -a "$wrapper" "$backup_v1/templates/wrapper.blade.php"
    [[ -f "$backup_v1/layouts/admin.blade.php" ]] || cp -a "$admin" "$backup_v1/layouts/admin.blade.php"

    if [[ ! -f "$backup_v1/css-state-saved" ]]; then
        if [[ -f "$theme_dir/theme.css" ]]; then
            mkdir -p "$backup_v1/public/themes/$THEME_ID"
            cp -a "$theme_dir/theme.css" "$backup_v1/public/themes/$THEME_ID/theme.css"
            touch "$backup_v1/css-existed"
        fi
        touch "$backup_v1/css-state-saved"
    fi

    say "Mengunduh stylesheet tema..."
    mkdir -p "$theme_dir"
    local tmp_css="$theme_dir/theme.css.tmp"
    fetch_file "theme.css" "$tmp_css"
    mv -f "$tmp_css" "$theme_dir/theme.css"
    chmod 755 "$PANEL_DIR/public/themes" "$theme_dir"
    chmod 644 "$theme_dir/theme.css"

    say "Memasang CSS ke layout client dan admin..."
    python3 - "$wrapper" "$admin" "$THEME_VERSION" <<'PY'
import pathlib, re, sys

version = sys.argv[3]
snippet = (
    '    <!-- XS-PEDIA COMIC THEME START -->\n'
    f'    <link rel="stylesheet" href="{{{{ asset(\'themes/xs-pedia-comic/theme.css\') }}}}?v={version}">\n'
    '    <!-- XS-PEDIA COMIC THEME END -->'
)

for raw_path in sys.argv[1:3]:
    path = pathlib.Path(raw_path)
    content = path.read_text(encoding='utf-8')
    if 'XS-PEDIA COMIC THEME START' in content:
        # Update the cache-busting version in an existing marker block.
        start = content.find('XS-PEDIA COMIC THEME START')
        end = content.find('XS-PEDIA COMIC THEME END', start)
        if end != -1:
            block = content[start:end]
            updated_block = re.sub(r'(\?v=)[^\"\']+', rf'\g<1>{version}', block)
            if updated_block != block:
                content = content[:start] + updated_block + content[end:]
                path.write_text(content, encoding='utf-8')
                print(f'[updated] Theme cache version: {path}')
            else:
                print(f'[skip] Theme link sudah terbaru: {path}')
        else:
            print(f'[warn] Marker theme tidak lengkap: {path}')
        continue
    match = re.search(r'</head\s*>', content, flags=re.IGNORECASE)
    if not match:
        raise SystemExit(f'[error] Tag </head> tidak ditemukan pada {path}; file tidak diubah.')
    prefix = content[:match.start()]
    suffix = content[match.start():]
    if prefix and not prefix.endswith(('\n', '\r')):
        prefix += '\n'
    content = prefix + snippet + '\n    ' + suffix
    path.write_text(content, encoding='utf-8')
    print(f'[patched] {path}')
PY

    grep -q 'XS-PEDIA COMIC THEME START' "$wrapper" || die "Link CSS gagal dipasang ke layout client."
    grep -q 'XS-PEDIA COMIC THEME START' "$admin" || die "Link CSS gagal dipasang ke layout admin."
    printf 'v1\n' > "$BACKUP_DIR/method"
    clear_views
    ok "Tema $THEME_NAME berhasil dipasang untuk Pterodactyl 1.x."
    say "Login, dashboard client, server page, dan admin panel menggunakan stylesheet yang sama."
}

install_v2() {
    local theme_dir="$PANEL_DIR/themes/$THEME_ID"
    local backup_v2="$BACKUP_DIR/v2"
    mkdir -p "$backup_v2"

    # Preserve the currently active theme assets and any existing theme with this ID once.
    if [[ ! -f "$backup_v2/initial-state-saved" ]]; then
        mkdir -p "$backup_v2/public-assets"
        if [[ -f "$PANEL_DIR/public/assets/theme.css" ]]; then
            cp -a "$PANEL_DIR/public/assets/theme.css" "$backup_v2/public-assets/theme.css"
            touch "$backup_v2/theme-css-existed"
        fi
        if [[ -d "$PANEL_DIR/public/assets/theme" ]]; then
            cp -a "$PANEL_DIR/public/assets/theme" "$backup_v2/public-assets/theme"
            touch "$backup_v2/theme-assets-existed"
        fi
        if [[ -d "$theme_dir" ]]; then
            cp -a "$theme_dir" "$backup_v2/previous-theme-dir"
            touch "$backup_v2/theme-dir-existed"
        fi
        touch "$backup_v2/initial-state-saved"
    fi

    say "Menyiapkan tema native Pterodactyl 2.x..."
    mkdir -p "$theme_dir"
    fetch_file "theme-v2/theme.json" "$theme_dir/theme.json"
    fetch_file "theme-v2/tokens.css" "$theme_dir/tokens.css"
    chmod 755 "$PANEL_DIR/themes" "$theme_dir"
    chmod 644 "$theme_dir/theme.json" "$theme_dir/tokens.css"

    (cd "$PANEL_DIR" && php artisan p:theme:apply "$THEME_ID") \
        || die "Perintah p:theme:apply gagal. Backup tersedia di $BACKUP_DIR."
    printf 'v2\n' > "$BACKUP_DIR/method"
    ok "Tema native $THEME_NAME berhasil diterapkan melalui sistem tema bawaan."
}

say "Panel terdeteksi: $PANEL_DIR"
if (cd "$PANEL_DIR" && php artisan list --raw 2>/dev/null | grep -q 'p:theme:apply'); then
    install_v2
else
    install_v1
fi

cat <<EOF

Selesai.
- Tema: $THEME_NAME ($THEME_VERSION)
- Panel: $PANEL_DIR
- Backup: $BACKUP_DIR
- Refresh browser: Ctrl + F5 / hapus cache browser bila tampilan lama masih tersimpan.
- Uninstall: bash uninstall.sh (atau jalankan uninstall.sh dari repository yang sama).

EOF

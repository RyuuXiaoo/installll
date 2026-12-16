#!/usr/bin/env bash
set -Eeuo pipefail

THEME_ID="xs-pedia-comic"
command -v php >/dev/null 2>&1 || { echo "[ERROR] PHP CLI tidak ditemukan." >&2; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo "[ERROR] python3 tidak ditemukan." >&2; exit 1; }

if [[ -n "${PANEL_DIR:-}" ]]; then
    :
elif [[ -f "$PWD/artisan" ]]; then
    PANEL_DIR="$PWD"
else
    PANEL_DIR="/var/www/pterodactyl"
fi
PANEL_DIR="$(cd "$PANEL_DIR" 2>/dev/null && pwd)" || { echo "[ERROR] Direktori panel tidak ditemukan." >&2; exit 1; }
[[ -f "$PANEL_DIR/artisan" ]] || { echo "[ERROR] File artisan tidak ditemukan di $PANEL_DIR." >&2; exit 1; }

BACKUP_DIR="$PANEL_DIR/.xs-pedia-comic-backup"
METHOD=""
[[ -f "$BACKUP_DIR/method" ]] && METHOD="$(cat "$BACKUP_DIR/method")"

if [[ "$METHOD" == "v2" ]]; then
    echo "[XS-PEDIA] Mengembalikan tema bawaan Pterodactyl 2.x..."
    (cd "$PANEL_DIR" && php artisan p:theme:reset) || echo "[WARN] p:theme:reset gagal; lanjut memulihkan backup."
    rm -rf "$PANEL_DIR/themes/$THEME_ID"
    [[ -f "$BACKUP_DIR/v2/theme-dir-existed" ]] && cp -a "$BACKUP_DIR/v2/previous-theme-dir" "$PANEL_DIR/themes/$THEME_ID"
    if [[ -f "$BACKUP_DIR/v2/theme-css-existed" ]]; then
        mkdir -p "$PANEL_DIR/public/assets"
        cp -a "$BACKUP_DIR/v2/public-assets/theme.css" "$PANEL_DIR/public/assets/theme.css"
    fi
    if [[ -f "$BACKUP_DIR/v2/theme-assets-existed" ]]; then
        rm -rf "$PANEL_DIR/public/assets/theme"
        cp -a "$BACKUP_DIR/v2/public-assets/theme" "$PANEL_DIR/public/assets/theme"
    fi
elif [[ "$METHOD" == "v1" ]]; then
    echo "[XS-PEDIA] Menghapus asset dari layout Pterodactyl 1.x..."
    python3 - \
      "$PANEL_DIR/resources/views/templates/wrapper.blade.php" \
      "$PANEL_DIR/resources/views/layouts/admin.blade.php" <<'PY'
import pathlib, re, sys
pattern = re.compile(
    r'<!-- XS-PEDIA COMIC THEME START -->.*?<!-- XS-PEDIA COMIC THEME END -->[ \t]*\r?\n?',
    flags=re.DOTALL,
)
for raw_path in sys.argv[1:]:
    path = pathlib.Path(raw_path)
    if not path.is_file():
        print(f'[skip] Tidak ditemukan: {path}')
        continue
    content = path.read_text(encoding='utf-8')
    updated, count = pattern.subn('', content, count=1)
    if count:
        path.write_text(updated, encoding='utf-8')
        print(f'[removed] {path}')
    else:
        print(f'[skip] Marker tema tidak ada: {path}')
PY
    theme_dir="$PANEL_DIR/public/themes/$THEME_ID"
    rm -rf "$theme_dir"
    backup_v1="$BACKUP_DIR/v1/public/themes/$THEME_ID"
    if [[ -f "$BACKUP_DIR/v1/css-existed" || -f "$BACKUP_DIR/v1/js-existed" ]]; then
        mkdir -p "$theme_dir"
        [[ -f "$BACKUP_DIR/v1/css-existed" ]] && cp -a "$backup_v1/theme.css" "$theme_dir/theme.css"
        [[ -f "$BACKUP_DIR/v1/js-existed" ]] && cp -a "$backup_v1/theme.js" "$theme_dir/theme.js"
    fi
else
    echo "[WARN] Metode instalasi tidak tercatat. Tidak ada file yang dihapus otomatis."
    echo "       Backup (bila ada): $BACKUP_DIR"
    exit 1
fi

(cd "$PANEL_DIR" && php artisan view:clear >/dev/null 2>&1) || true
rm -f "$BACKUP_DIR/method"
echo "[OK] XS-Pedia Comic Theme sudah dilepas. Backup asli tetap disimpan di: $BACKUP_DIR"

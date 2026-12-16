/*
 * XS-Pedia Comic Theme runtime for Pterodactyl Panel 1.x.
 * Visual-only enhancement. Preferences (including uploaded background) are
 * stored in this browser's localStorage; no panel API or authentication is used.
 */
(function () {
    'use strict';

    if (window.__XSPediaComicThemeV120) return;
    window.__XSPediaComicThemeV120 = true;

    var STORAGE_KEY = 'xspedia-comic-theme-settings-v1';
    var PALETTE = {
        blue:   { label: 'Biru',   color: '#2864e8', dark: '#1746a2', soft: '#dbeafe', end: '#69d4eb' },
        purple: { label: 'Ungu',   color: '#7c3aed', dark: '#5521b5', soft: '#ede9fe', end: '#c4b5fd' },
        red:    { label: 'Merah',  color: '#e43b4f', dark: '#a91f35', soft: '#fee2e2', end: '#fb7185' },
        green:  { label: 'Hijau',  color: '#159b62', dark: '#0c7045', soft: '#dcfce7', end: '#6ee7b7' },
        orange: { label: 'Oranye', color: '#f07818', dark: '#b94e0b', soft: '#ffedd5', end: '#fdba74' },
        pink:   { label: 'Pink',   color: '#db2777', dark: '#9d174d', soft: '#fce7f3', end: '#f9a8d4' },
        cyan:   { label: 'Cyan',   color: '#0891b2', dark: '#0e7490', soft: '#cffafe', end: '#67e8f9' }
    };

    var settings = { accent: 'blue', gradient: true, wallpaper: '' };
    var selectedFileName = '';
    var settingsSnapshot = null;
    var observer = null;

    function loadSettings() {
        try {
            var raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            var saved = JSON.parse(raw);
            if (saved && PALETTE[saved.accent]) settings.accent = saved.accent;
            if (saved && typeof saved.gradient === 'boolean') settings.gradient = saved.gradient;
            if (saved && typeof saved.wallpaper === 'string' && saved.wallpaper.indexOf('data:image/') === 0) {
                settings.wallpaper = saved.wallpaper;
            }
        } catch (error) {
            console.warn('[XS-PEDIA] Pengaturan tema tidak dapat dibaca:', error);
        }
    }

    function applySettings() {
        var palette = PALETTE[settings.accent] || PALETTE.blue;
        var root = document.documentElement;
        root.style.setProperty('--xpc-blue', palette.color);
        root.style.setProperty('--xpc-blue-dark', palette.dark);
        root.style.setProperty('--xpc-accent-soft', palette.soft);
        root.style.setProperty('--xpc-accent-gradient', settings.gradient
            ? 'linear-gradient(115deg, ' + palette.color + ' 0%, ' + palette.end + ' 100%)'
            : palette.color);
        root.style.setProperty('--xpc-accent-gradient-strong', settings.gradient
            ? 'linear-gradient(115deg, ' + palette.dark + ' 0%, ' + palette.color + ' 100%)'
            : palette.color);

        if (settings.wallpaper) {
            root.style.setProperty('--xpc-wallpaper-image', 'url("' + settings.wallpaper + '")');
            document.body.classList.add('xpc-wallpaper-active');
        } else {
            root.style.removeProperty('--xpc-wallpaper-image');
            document.body.classList.remove('xpc-wallpaper-active');
        }
    }

    function isServerPage() {
        return /\/server\/[^/]+/.test(window.location.pathname);
    }

    function markServerNavigation() {
        if (!isServerPage()) return;
        var routePattern = /\/server\/[^/]+\/(console|files|databases|schedules|users|backups|network|startup|settings|activity)(?:\/|$|[?#])/i;
        var candidates = Array.prototype.slice.call(document.querySelectorAll('nav, [role="navigation"], ul'));
        var best = null;
        var bestScore = 0;

        candidates.forEach(function (container) {
            var links = container.querySelectorAll('a[href]');
            var hits = 0;
            Array.prototype.forEach.call(links, function (link) {
                if (routePattern.test(link.getAttribute('href') || '')) hits++;
            });
            if (hits > bestScore) {
                best = container;
                bestScore = hits;
            }
        });

        if (!best || bestScore < 3) {
            var allLinks = document.querySelectorAll('a[href]');
            Array.prototype.forEach.call(allLinks, function (link) {
                if (!routePattern.test(link.getAttribute('href') || '')) return;
                var parent = link.parentElement;
                for (var depth = 0; parent && depth < 5; depth++, parent = parent.parentElement) {
                    if (parent.querySelectorAll('a[href]').length >= 3) {
                        var count = 0;
                        Array.prototype.forEach.call(parent.querySelectorAll('a[href]'), function (candidate) {
                            if (routePattern.test(candidate.getAttribute('href') || '')) count++;
                        });
                        if (count > bestScore) {
                            best = parent;
                            bestScore = count;
                        }
                    }
                }
            });
        }

        if (!best || bestScore < 3) return;
        best.classList.add('xpc-server-nav');
        best.setAttribute('aria-label', 'Navigasi server');
        Array.prototype.forEach.call(best.querySelectorAll('a[href]'), function (link) {
            if (!routePattern.test(link.getAttribute('href') || '')) return;
            link.classList.add('xpc-server-nav-link');
            try {
                var target = new URL(link.href, window.location.origin);
                if (target.pathname.replace(/\/$/, '') === window.location.pathname.replace(/\/$/, '')) {
                    link.classList.add('xpc-server-nav-active');
                    link.setAttribute('aria-current', 'page');
                }
            } catch (ignore) { /* Keep the original anchor behavior. */ }
        });
    }

    function markServerWidgets() {
        var onServerPage = isServerPage();
        document.body.classList.toggle('xpc-server-page', onServerPage);
        if (!onServerPage) return;

        var metricPattern = /^(Address|Uptime|CPU Load|Memory|Disk|Network\s*\(Inbound\)|Network\s*\(Outbound\))/i;
        Array.prototype.forEach.call(document.querySelectorAll('#app div, #app section, #app article'), function (element) {
            if (element.classList.contains('xpc-metric-card')) return;
            var text = (element.innerText || '').replace(/\s+/g, ' ').trim();
            var matchedLabel = text.match(metricPattern);
            if (text.length > 125 || !matchedLabel || text.length <= matchedLabel[0].length + 2) return;
            if (element.querySelectorAll('div,span').length > 12) return;
            element.classList.add('xpc-metric-card');
        });

        Array.prototype.forEach.call(document.querySelectorAll('#app h1, #app h2, #app h3, #app h4'), function (heading) {
            var title = (heading.textContent || '').trim();
            if (!/^(CPU Load|Memory|Disk|Network)/i.test(title)) return;
            var parent = heading.parentElement;
            for (var i = 0; parent && i < 4; i++, parent = parent.parentElement) {
                if (parent.querySelector('canvas, svg')) {
                    parent.classList.add('xpc-chart-card');
                    break;
                }
            }
        });

        Array.prototype.forEach.call(document.querySelectorAll('#app .xterm, #app .xterm-screen, #app .terminal'), function (terminal) {
            var frame = terminal.closest('[class*="bg-"]') || terminal.parentElement;
            if (frame) frame.classList.add('xpc-console-frame');
        });

        markServerNavigation();
    }

    function createSettingsPanel() {
        if (document.getElementById('xpc-theme-overlay')) return;

        var overlay = document.createElement('div');
        overlay.id = 'xpc-theme-overlay';
        overlay.className = 'xpc-theme-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        overlay.innerHTML = [
            '<section class="xpc-theme-dialog" role="dialog" aria-modal="true" aria-labelledby="xpc-theme-title">',
            '  <header class="xpc-theme-dialog-head">',
            '    <div><span class="xpc-theme-kicker">XS-PEDIA / APPEARANCE</span><h2 id="xpc-theme-title">Comic Theme Settings</h2></div>',
            '    <button type="button" class="xpc-theme-close" data-xpc-close aria-label="Tutup">&times;</button>',
            '  </header>',
            '  <div class="xpc-theme-dialog-body">',
            '    <section class="xpc-theme-section"><h3>Warna utama</h3><p>Pilih satu dari tujuh warna dasar.</p>',
            '      <div class="xpc-theme-swatches" role="group" aria-label="Pilihan warna">',
            '        <button type="button" class="xpc-swatch" data-xpc-color="blue" aria-label="Biru"><span></span><small>Biru</small></button>',
            '        <button type="button" class="xpc-swatch" data-xpc-color="purple" aria-label="Ungu"><span></span><small>Ungu</small></button>',
            '        <button type="button" class="xpc-swatch" data-xpc-color="red" aria-label="Merah"><span></span><small>Merah</small></button>',
            '        <button type="button" class="xpc-swatch" data-xpc-color="green" aria-label="Hijau"><span></span><small>Hijau</small></button>',
            '        <button type="button" class="xpc-swatch" data-xpc-color="orange" aria-label="Oranye"><span></span><small>Oranye</small></button>',
            '        <button type="button" class="xpc-swatch" data-xpc-color="pink" aria-label="Pink"><span></span><small>Pink</small></button>',
            '        <button type="button" class="xpc-swatch" data-xpc-color="cyan" aria-label="Cyan"><span></span><small>Cyan</small></button>',
            '      </div>',
            '      <label class="xpc-theme-check"><input type="checkbox" id="xpc-gradient-toggle"><span>Aktifkan gradasi warna</span></label>',
            '    </section>',
            '    <section class="xpc-theme-section"><h3>Background server</h3><p>Pilih foto untuk latar halaman server. Foto akan dikompres otomatis.</p>',
            '      <label class="xpc-file-picker"><input type="file" id="xpc-background-file" accept="image/png,image/jpeg,image/webp,image/gif"><span class="xpc-file-icon">▧</span><span><strong>Pilih foto</strong><small>JPG, PNG, WEBP atau GIF · maksimal 8 MB</small></span></label>',
            '      <div class="xpc-theme-preview" id="xpc-background-preview"><span>Belum ada foto dipilih</span></div>',
            '      <button type="button" class="xpc-theme-clear" id="xpc-background-clear">Hapus foto background</button>',
            '    </section>',
            '    <p class="xpc-theme-note">Pengaturan tersimpan di browser/perangkat ini. Foto dan warna akan tetap aktif saat membuka halaman server dari browser yang sama, tetapi belum tersinkron ke browser pengguna lain.</p>',
            '    <div class="xpc-theme-feedback" id="xpc-theme-feedback" role="status" aria-live="polite"></div>',
            '  </div>',
            '  <footer class="xpc-theme-dialog-foot"><button type="button" class="xpc-theme-cancel" data-xpc-close>Batal</button><button type="button" class="xpc-theme-save" id="xpc-theme-save">Simpan tampilan</button></footer>',
            '</section>'
        ].join('');
        document.body.appendChild(overlay);

        overlay.addEventListener('click', function (event) {
            if (event.target === overlay || event.target.closest('[data-xpc-close]')) closeSettings();
        });

        overlay.querySelectorAll('[data-xpc-color]').forEach(function (button) {
            button.addEventListener('click', function () {
                settings.accent = button.getAttribute('data-xpc-color');
                syncControls();
                applySettings();
            });
        });

        overlay.querySelector('#xpc-gradient-toggle').addEventListener('change', function (event) {
            settings.gradient = Boolean(event.target.checked);
            applySettings();
        });

        overlay.querySelector('#xpc-background-file').addEventListener('change', function (event) {
            var file = event.target.files && event.target.files[0];
            if (!file) return;
            var feedback = overlay.querySelector('#xpc-theme-feedback');
            if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
                feedback.textContent = 'Format foto tidak didukung. Gunakan JPG, PNG, WEBP, atau GIF.';
                event.target.value = '';
                return;
            }
            if (file.size > 8 * 1024 * 1024) {
                feedback.textContent = 'Ukuran foto maksimal 8 MB.';
                event.target.value = '';
                return;
            }
            compressImage(file).then(function (dataUrl) {
                settings.wallpaper = dataUrl;
                selectedFileName = file.name;
                updatePreview();
                applySettings();
                feedback.textContent = 'Foto siap. Tekan “Simpan tampilan” untuk menyimpan.';
            }).catch(function () {
                feedback.textContent = 'Foto gagal diproses. Coba pilih gambar lain.';
            });
        });

        overlay.querySelector('#xpc-background-clear').addEventListener('click', function () {
            settings.wallpaper = '';
            selectedFileName = '';
            overlay.querySelector('#xpc-background-file').value = '';
            updatePreview();
            applySettings();
            overlay.querySelector('#xpc-theme-feedback').textContent = 'Background akan dihapus setelah disimpan.';
        });

        overlay.querySelector('#xpc-theme-save').addEventListener('click', function () {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
                settingsSnapshot = { accent: settings.accent, gradient: settings.gradient, wallpaper: settings.wallpaper };
                applySettings();
                overlay.querySelector('#xpc-theme-feedback').textContent = 'Tampilan berhasil disimpan di browser ini.';
            } catch (error) {
                overlay.querySelector('#xpc-theme-feedback').textContent = 'Penyimpanan penuh. Gunakan foto yang lebih kecil atau hapus foto lama.';
            }
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && overlay.classList.contains('xpc-open')) closeSettings();
        });
        syncControls();
    }

    function compressImage(file) {
        return new Promise(function (resolve, reject) {
            var reader = new FileReader();
            reader.onerror = reject;
            reader.onload = function () {
                var image = new Image();
                image.onerror = reject;
                image.onload = function () {
                    var maxDimension = 1920;
                    var ratio = Math.min(1, maxDimension / Math.max(image.width, image.height));
                    var canvas = document.createElement('canvas');
                    canvas.width = Math.max(1, Math.round(image.width * ratio));
                    canvas.height = Math.max(1, Math.round(image.height * ratio));
                    var context = canvas.getContext('2d');
                    if (!context) return reject(new Error('Canvas tidak tersedia'));
                    context.drawImage(image, 0, 0, canvas.width, canvas.height);
                    resolve(canvas.toDataURL('image/jpeg', 0.78));
                };
                image.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    function syncControls() {
        var overlay = document.getElementById('xpc-theme-overlay');
        if (!overlay) return;
        overlay.querySelectorAll('[data-xpc-color]').forEach(function (button) {
            var active = button.getAttribute('data-xpc-color') === settings.accent;
            button.classList.toggle('is-selected', active);
            button.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        overlay.querySelector('#xpc-gradient-toggle').checked = settings.gradient;
        updatePreview();
    }

    function updatePreview() {
        var overlay = document.getElementById('xpc-theme-overlay');
        if (!overlay) return;
        var preview = overlay.querySelector('#xpc-background-preview');
        if (settings.wallpaper) {
            preview.style.backgroundImage = 'linear-gradient(rgba(10,20,35,.12), rgba(10,20,35,.12)), url("' + settings.wallpaper + '")';
            preview.innerHTML = '<span class="xpc-preview-label">' + escapeText(selectedFileName || 'Foto background tersimpan') + '</span>';
        } else {
            preview.style.backgroundImage = '';
            preview.innerHTML = '<span>Belum ada foto dipilih</span>';
        }
    }

    function escapeText(value) {
        return String(value).replace(/[&<>"']/g, function (char) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char];
        });
    }

    function openSettings() {
        createSettingsPanel();
        settingsSnapshot = { accent: settings.accent, gradient: settings.gradient, wallpaper: settings.wallpaper };
        selectedFileName = '';
        var overlay = document.getElementById('xpc-theme-overlay');
        syncControls();
        overlay.classList.add('xpc-open');
        overlay.setAttribute('aria-hidden', 'false');
        document.body.classList.add('xpc-theme-modal-open');
    }

    function closeSettings() {
        var overlay = document.getElementById('xpc-theme-overlay');
        if (!overlay) return;
        if (settingsSnapshot) {
            settings = { accent: settingsSnapshot.accent, gradient: settingsSnapshot.gradient, wallpaper: settingsSnapshot.wallpaper };
            applySettings();
            syncControls();
        }
        settingsSnapshot = null;
        overlay.classList.remove('xpc-open');
        overlay.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('xpc-theme-modal-open');
    }

    function addAdminMenu() {
        if (!document.body.classList.contains('skin-blue')) return;
        var menu = document.querySelector('.main-sidebar .sidebar-menu');
        if (!menu || menu.querySelector('.xpc-theme-menu-item')) return;
        var item = document.createElement('li');
        item.className = 'xpc-theme-menu-item';
        item.innerHTML = '<a href="#xpc-comic-theme" aria-label="Pengaturan background dan tema"><i class="fa fa-picture-o" aria-hidden="true"></i><span>Background &amp; Theme</span><small>FOTO, WARNA & GRADASI</small></a>';
        item.addEventListener('click', function (event) {
            event.preventDefault();
            openSettings();
        });
        menu.appendChild(item);
        createSettingsPanel();
    }

    function refresh() {
        addAdminMenu();
        markServerWidgets();
    }

    function startObserver() {
        if (!window.MutationObserver || observer) return;
        observer = new MutationObserver(function () {
            if (window.__xpcRefreshQueued) return;
            window.__xpcRefreshQueued = true;
            window.requestAnimationFrame(function () {
                window.__xpcRefreshQueued = false;
                refresh();
            });
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    loadSettings();
    applySettings();
    refresh();
    startObserver();
    window.addEventListener('popstate', refresh);
    window.addEventListener('hashchange', refresh);
    ['pushState', 'replaceState'].forEach(function (method) {
        var original = window.history[method];
        if (typeof original !== 'function' || original.__xpcWrapped) return;
        var wrapped = function () {
            var result = original.apply(this, arguments);
            window.dispatchEvent(new Event('xpc:locationchange'));
            return result;
        };
        wrapped.__xpcWrapped = true;
        window.history[method] = wrapped;
    });
    window.addEventListener('xpc:locationchange', refresh);
    window.addEventListener('load', refresh);
}());

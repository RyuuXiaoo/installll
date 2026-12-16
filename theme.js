/*
 * XS-Pedia Comic Theme runtime for Pterodactyl Panel 1.x.
 * Visual-only enhancement. It does not replace Pterodactyl's router, upload
 * handlers, API calls, authentication or server controls.
 */
(function () {
    'use strict';

    if (window.__XSPediaComicThemeV144) return;
    window.__XSPediaComicThemeV144 = true;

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
    var ROUTE_PATTERN = /\/server\/[^/]+\/(console|files|databases|schedules|users|backups|network|startup|settings|activity)(?:\/|$|[?#])/i;
    var settings = { accent: 'blue', gradient: true, wallpaper: '', logo: '', whatsapp: '' };
    var navMenu = null;
    var navDrawer = null;
    var navBackdrop = null;
    var menuListenersBound = false;
    var lastButtonCheck = 0;
    var selectedFileName = '';
    var selectedLogoName = '';
    var settingsSnapshot = null;
    var observer = null;
    var originalFaviconHref = null;

    function loadSettings() {
        try {
            var raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            var saved = JSON.parse(raw);
            if (saved && PALETTE[saved.accent]) settings.accent = saved.accent;
            if (saved && typeof saved.gradient === 'boolean') settings.gradient = saved.gradient;
            if (saved && typeof saved.wallpaper === 'string' && saved.wallpaper.indexOf('data:image/') === 0) settings.wallpaper = saved.wallpaper;
            if (saved && typeof saved.logo === 'string' && saved.logo.indexOf('data:image/') === 0) settings.logo = saved.logo;
            if (saved && typeof saved.whatsapp === 'string') settings.whatsapp = saved.whatsapp.replace(/\D/g, '');
        } catch (error) {
            console.warn('[XS-PEDIA] Pengaturan tema tidak dapat dibaca:', error);
        }
    }

    function getPalette() {
        return PALETTE[settings.accent] || PALETTE.blue;
    }

    function applySettings() {
        var palette = getPalette();
        var root = document.documentElement;
        root.style.setProperty('--xpc-blue', palette.color);
        root.style.setProperty('--xpc-blue-dark', palette.dark);
        root.style.setProperty('--xpc-accent-soft', palette.soft);
        root.style.setProperty('--xpc-accent-end', palette.end);
        root.style.setProperty('--xpc-accent-gradient', settings.gradient
            ? 'linear-gradient(115deg, ' + palette.color + ' 0%, ' + palette.end + ' 100%)'
            : palette.color);
        root.style.setProperty('--xpc-accent-gradient-strong', settings.gradient
            ? 'linear-gradient(115deg, ' + palette.dark + ' 0%, ' + palette.color + ' 100%)'
            : palette.color);

        var isAdmin = document.body.classList.contains('skin-blue');
        var hasWallpaper = Boolean(settings.wallpaper) && !isAdmin;
        document.body.classList.toggle('xpc-wallpaper-active', hasWallpaper);
        if (settings.wallpaper) root.style.setProperty('--xpc-wallpaper-image', 'url("' + settings.wallpaper + '")');
        else root.style.removeProperty('--xpc-wallpaper-image');

        applyPageClasses();
        applyBrandLogo();
        applyFavicon();
    }

    function isServerPage() {
        return /\/server\/[^/]+(?:\/|$)/i.test(window.location.pathname);
    }

    function isFilesPage() {
        return /\/server\/[^/]+\/files(?:\/|$)/i.test(window.location.pathname);
    }

    function isLoginPage() {
        return /\/auth(?:\/|$)/i.test(window.location.pathname) || /\/login(?:\/|$)/i.test(window.location.pathname);
    }

    function isServerListPage() {
        return !isServerPage() && !isLoginPage() && !document.body.classList.contains('skin-blue');
    }

    function applyPageClasses() {
        var body = document.body;
        if (!body) return;
        var path = window.location.pathname || '';
        var clientPage = !body.classList.contains('skin-blue');
        body.classList.toggle('xpc-client-page', clientPage);
        body.classList.toggle('xpc-login-page', clientPage && isLoginPage());
        body.classList.toggle('xpc-server-page', clientPage && isServerPage());
        body.classList.toggle('xpc-server-list-page', clientPage && isServerListPage());
        body.classList.toggle('xpc-files-page', clientPage && isFilesPage());
        body.classList.toggle('xpc-activity-page', clientPage && /\/server\/[^/]+\/activity/i.test(path));
        body.classList.toggle('xpc-network-page', clientPage && /\/server\/[^/]+\/network/i.test(path));
        applyWallpaperSurface();
    }

    function applyWallpaperSurface() {
        if (!document.body.classList.contains('xpc-wallpaper-active')) return;
        var app = document.getElementById('app');
        if (!app) return;
        app.classList.add('xpc-wallpaper-app');
        if (app.firstElementChild) app.firstElementChild.classList.add('xpc-wallpaper-app-root');
    }

    function applyBrandLogo() {
        var oldLogo = document.querySelector('.xpc-login-brand');
        var customLogo = isLoginPage() && Boolean(settings.logo) && !document.body.classList.contains('skin-blue');
        // A custom logo replaces Pterodactyl's mascot (hidden through CSS).
        document.body.classList.toggle('xpc-custom-login-logo', customLogo);
        if (!customLogo) {
            if (oldLogo) oldLogo.remove();
            return;
        }

        var app = document.getElementById('app') || document.body;
        var passwordInput = app.querySelector('input[type="password"]');
        var form = passwordInput ? passwordInput.closest('form') : app.querySelector('form');
        var card = null;
        if (form) {
            card = form.closest('[data-testid="login-card"], .auth-card');
            if (!card) {
                var parent = form.parentElement;
                for (var depth = 0; parent && depth < 6 && parent !== app; depth++, parent = parent.parentElement) {
                    var rect = parent.getBoundingClientRect();
                    if (rect.width >= 250 && rect.height >= 180) {
                        card = parent;
                        break;
                    }
                }
            }
        }
        if (!card) {
            if (oldLogo) oldLogo.remove();
            return;
        }

        var brand = oldLogo || document.createElement('div');
        if (!oldLogo) {
            brand.className = 'xpc-login-brand';
            brand.setAttribute('aria-label', 'Logo panel');
            var image = document.createElement('img');
            image.alt = 'Logo panel';
            image.draggable = false;
            image.className = 'xpc-brand-img';
            brand.appendChild(image);
        }
        var img = brand.querySelector('img');
        if (img.src !== settings.logo) img.src = settings.logo;
        // Keep it as the first item in the card so it follows the card's own layout.
        if (brand.parentElement !== card || card.firstElementChild !== brand) {
            card.insertBefore(brand, card.firstElementChild);
        }
    }

    function applyFavicon() {
        var icon = document.querySelector('link[rel~="icon"]');
        if (!icon && settings.logo) {
            icon = document.createElement('link');
            icon.rel = 'icon';
            document.head.appendChild(icon);
        }
        if (!icon) return;
        if (originalFaviconHref === null) originalFaviconHref = icon.getAttribute('href') || '';
        icon.href = settings.logo || originalFaviconHref;
    }

    function routeLinks(container) {
        if (!container) return [];
        return Array.prototype.filter.call(container.querySelectorAll('a[href]'), function (link) {
            return ROUTE_PATTERN.test(link.getAttribute('href') || '');
        });
    }

    function findServerNavigation() {
        var root = document.getElementById('app') || document;
        var candidates = root.querySelectorAll('nav, [role="navigation"], ul');
        var best = null;
        var bestHits = 0;
        var bestSize = Infinity;
        Array.prototype.forEach.call(candidates, function (container) {
            if (container.id === 'xpc-server-menu-root' || container.closest('#xpc-server-menu-root')) return;
            var hits = routeLinks(container).length;
            if (hits < 5) return;
            var size = container.querySelectorAll('*').length;
            if (hits > bestHits || (hits === bestHits && size < bestSize)) {
                best = container;
                bestHits = hits;
                bestSize = size;
            }
        });
        return best;
    }

    function routeLabel(link) {
        var label = (link.textContent || '').replace(/\s+/g, ' ').trim();
        if (!label) label = link.getAttribute('aria-label') || link.getAttribute('title') || 'Menu';
        return label;
    }

    function ensureServerMenu() {
        if (navMenu && navMenu.isConnected && navDrawer && navBackdrop) return navMenu;
        removeServerMenu();

        navMenu = document.createElement('div');
        navMenu.id = 'xpc-server-menu-root';
        navMenu.className = 'xpc-server-menu-root';
        navMenu.innerHTML = [
            '<button type="button" class="xpc-server-menu-trigger" aria-expanded="false" aria-controls="xpc-server-drawer">',
            '  <span class="xpc-server-menu-bars" aria-hidden="true"><i></i><i></i><i></i></span>',
            '  <span class="xpc-server-menu-current">Menu server</span>',
            '</button>'
        ].join('');
        document.body.appendChild(navMenu);

        navDrawer = document.createElement('aside');
        navDrawer.id = 'xpc-server-drawer';
        navDrawer.className = 'xpc-server-drawer';
        navDrawer.setAttribute('aria-label', 'Menu server');
        navDrawer.innerHTML = [
            '<div class="xpc-server-drawer-head"><span>MENU SERVER</span>',
            '<button type="button" class="xpc-server-drawer-close" aria-label="Tutup menu">&times;</button></div>',
            '<nav class="xpc-server-drawer-list" aria-label="Menu server"></nav>'
        ].join('');
        document.body.appendChild(navDrawer);

        navBackdrop = document.createElement('div');
        navBackdrop.className = 'xpc-server-drawer-backdrop';
        document.body.appendChild(navBackdrop);

        navMenu.querySelector('.xpc-server-menu-trigger').addEventListener('click', function () {
            setMenuOpen(!isMenuOpen());
        });
        navDrawer.querySelector('.xpc-server-drawer-close').addEventListener('click', function () {
            setMenuOpen(false);
        });
        navBackdrop.addEventListener('click', function () {
            setMenuOpen(false);
        });
        if (!menuListenersBound) {
            menuListenersBound = true;
            document.addEventListener('keydown', function (event) {
                if (event.key === 'Escape') setMenuOpen(false);
            });
        }
        return navMenu;
    }

    function setMenuOpen(open) {
        if (!navMenu || !navDrawer || !navBackdrop) return;
        navDrawer.classList.toggle('is-open', open);
        navBackdrop.classList.toggle('is-open', open);
        navMenu.querySelector('.xpc-server-menu-trigger').setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    function isMenuOpen() {
        return Boolean(navDrawer) && navDrawer.classList.contains('is-open');
    }

    function renderServerMenu(nativeNav) {
        var root = ensureServerMenu();
        var list = navDrawer.querySelector('.xpc-server-drawer-list');
        var links = routeLinks(nativeNav);
        var match = window.location.pathname.match(ROUTE_PATTERN);
        var currentRoute = match ? match[1].toLowerCase() : 'console';
        var signature = currentRoute + '||' + links.map(function (link) {
            return link.getAttribute('href') + '|' + routeLabel(link);
        }).join('||');
        if (root.__xpcSignature !== signature) {
            root.__xpcSignature = signature;
            list.innerHTML = '';
            links.forEach(function (original) {
                var linkMatch = (original.getAttribute('href') || '').match(ROUTE_PATTERN);
                var active = Boolean(linkMatch) && linkMatch[1].toLowerCase() === currentRoute;
                var item = document.createElement('a');
                item.href = original.href;
                item.className = 'xpc-server-drawer-item' + (active ? ' is-active' : '');
                item.setAttribute('role', 'menuitem');
                item.textContent = routeLabel(original);
                if (active) item.setAttribute('aria-current', 'page');
                item.addEventListener('click', function (event) {
                    event.preventDefault();
                    setMenuOpen(false);
                    // Invoke Pterodactyl's own router link so React Router handles the navigation.
                    original.click();
                });
                list.appendChild(item);
            });
        }
        var activeItem = list.querySelector('.is-active');
        root.querySelector('.xpc-server-menu-current').textContent = activeItem ? activeItem.textContent : 'Menu server';
        return root;
    }

    function removeServerMenu() {
        [navMenu, navDrawer, navBackdrop].forEach(function (node) {
            if (node) node.remove();
        });
        navMenu = null;
        navDrawer = null;
        navBackdrop = null;
    }

    function markServerNavigation() {
        if (!isServerPage()) return;
        var nativeNav = findServerNavigation();
        if (!nativeNav) return;

        nativeNav.classList.add('xpc-server-nav-hidden');
        var rect = nativeNav.getBoundingClientRect();
        var root = renderServerMenu(nativeNav);
        root.style.top = (rect.top + window.pageYOffset) + 'px';
        root.style.left = (rect.left + window.pageXOffset + 10) + 'px';
    }

    // Grey panels on client pages become light comic paper. Text inside them is darkened
    // (labels, helper text) so it stays readable. Dark surfaces such as the console are left alone.
    function softenGreyPanels() {
        var root = document.getElementById('app');
        if (!root) return;
        Array.prototype.forEach.call(root.querySelectorAll('div, section, aside'), function (node) {
            if (node.__xpcSoftChecked) return;
            node.__xpcSoftChecked = true;
            var color = parseColor(window.getComputedStyle(node).backgroundColor);
            if (!color || color.a < 0.5) return;
            var spread = Math.max(color.r, color.g, color.b) - Math.min(color.r, color.g, color.b);
            var average = (color.r + color.g + color.b) / 3;
            if (spread <= 28 && average >= 60 && average <= 160) node.classList.add('xpc-soft-panel');
        });
    }

    function parseColor(value) {
        var match = (value || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (!match) return null;
        return { r: +match[1], g: +match[2], b: +match[3], a: match[4] === undefined ? 1 : parseFloat(match[4]) };
    }

    function luminance(color) {
        return (0.299 * color.r + 0.587 * color.g + 0.114 * color.b) / 255;
    }

    // Colour behind an element: a colour object, 'unknown' (a gradient or image), or null (nothing).
    function effectiveBackground(element) {
        var node = element;
        while (node && node.nodeType === 1) {
            var style = window.getComputedStyle(node);
            if (/url\(|linear-gradient/.test(style.backgroundImage || '')) return 'unknown';
            var color = parseColor(style.backgroundColor);
            if (color && color.a >= 0.5) return color;
            node = node.parentElement;
        }
        return null;
    }

    // Some buttons ended up with light text on a light surface, so their label was invisible.
    // Check each button's real colours and fix the label colour (or give it the accent surface).
    function fixButtonContrast() {
        var now = Date.now();
        if (now - lastButtonCheck < 400) return;
        lastButtonCheck = now;
        var root = document.getElementById('app');
        if (!root) return;
        Array.prototype.forEach.call(root.querySelectorAll('button'), function (button) {
            var label = (button.textContent || '').trim().toLowerCase();
            if (label === 'start') {
                button.classList.add('xpc-power-start');
                return;
            }
            if (label === 'restart') {
                button.classList.add('xpc-power-restart');
                return;
            }
            if (label === 'stop' || label === 'kill') {
                button.classList.add('xpc-power-stop');
                return;
            }
            var text = parseColor(window.getComputedStyle(button).color);
            var textLight = Boolean(text) && luminance(text) > 0.6;
            var behind = effectiveBackground(button);
            var lightBehind = Boolean(behind) && behind !== 'unknown' && luminance(behind) > 0.6;
            button.classList.toggle('xpc-btn-dark-text', textLight && lightBehind);
            button.classList.toggle('xpc-btn-accent', textLight && behind === null);
        });
    }

    // Find the full-width client top bar (logo, search, server list, account) and give it comic styling.
    function markClientTopbar() {
        var app = document.getElementById('app');
        if (!app || document.body.classList.contains('skin-blue')) return;
        var brand = app.querySelector('.font-header') || app.querySelector('a[href="/"]');
        if (!brand) return;
        brand.classList.add('xpc-brand-link');
        var bar = null;
        var node = brand;
        for (var depth = 0; node && node !== app && depth < 7; depth++, node = node.parentElement) {
            var rect = node.getBoundingClientRect();
            var fullWidth = rect.width >= window.innerWidth * 0.9;
            var barHeight = rect.height >= 30 && rect.height <= 120;
            if (fullWidth && barHeight) bar = node;
            else if (bar) break;
        }
        if (bar) bar.classList.add('xpc-comic-topbar');
    }

    // With a WhatsApp number set, the top-bar brand opens that chat. Without one it keeps Pterodactyl's link.
    function handleBrandClick(event) {
        if (!settings.whatsapp || !event.target || !event.target.closest) return;
        if (!event.target.closest('.xpc-brand-link')) return;
        event.preventDefault();
        event.stopPropagation();
        window.open('https://wa.me/' + settings.whatsapp, '_blank', 'noopener');
    }

    function createWhatsappDialog() {
        if (document.getElementById('xpc-wa-overlay')) return;
        var overlay = document.createElement('div');
        overlay.id = 'xpc-wa-overlay';
        overlay.className = 'xpc-theme-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        overlay.innerHTML = [
            '<section class="xpc-theme-dialog" role="dialog" aria-modal="true" aria-labelledby="xpc-wa-title">',
            '  <header class="xpc-theme-dialog-head">',
            '    <div><span class="xpc-theme-kicker">XS-PEDIA / CONTACT</span><h2 id="xpc-wa-title">Link WhatsApp</h2></div>',
            '    <button type="button" class="xpc-theme-close" data-xpc-close aria-label="Tutup">&times;</button>',
            '  </header>',
            '  <div class="xpc-theme-dialog-body">',
            '    <section class="xpc-theme-section"><h3>Nomor tujuan</h3>',
            '      <p>Judul/logo di navbar atas akan membuka chat WhatsApp ke nomor ini. Kosongkan nomor untuk kembali ke Pterodactyl.</p>',
            '      <input type="tel" id="xpc-wa-input" class="xpc-wa-input" inputmode="tel" autocomplete="off" placeholder="Contoh: 081234567890">',
            '      <div class="xpc-wa-preview" id="xpc-wa-preview"></div>',
            '    </section>',
            '    <div class="xpc-theme-feedback" id="xpc-wa-feedback" role="status" aria-live="polite"></div>',
            '  </div>',
            '  <footer class="xpc-theme-dialog-foot"><button type="button" class="xpc-theme-cancel" data-xpc-close>Tutup</button><button type="button" class="xpc-theme-clear" id="xpc-wa-clear">Hapus nomor</button><button type="button" class="xpc-theme-save" id="xpc-wa-save">Simpan</button></footer>',
            '</section>'
        ].join('');
        document.body.appendChild(overlay);

        overlay.addEventListener('click', function (event) {
            if (event.target === overlay || event.target.closest('[data-xpc-close]')) closeWhatsappDialog();
        });
        overlay.querySelector('#xpc-wa-input').addEventListener('input', updateWhatsappPreview);
        overlay.querySelector('#xpc-wa-save').addEventListener('click', saveWhatsapp);
        overlay.querySelector('#xpc-wa-clear').addEventListener('click', function () {
            overlay.querySelector('#xpc-wa-input').value = '';
            saveWhatsapp();
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && overlay.classList.contains('xpc-open')) closeWhatsappDialog();
        });
    }

    function openWhatsappDialog() {
        createWhatsappDialog();
        var overlay = document.getElementById('xpc-wa-overlay');
        overlay.querySelector('#xpc-wa-input').value = settings.whatsapp || '';
        overlay.querySelector('#xpc-wa-feedback').textContent = '';
        updateWhatsappPreview();
        overlay.classList.add('xpc-open');
        overlay.setAttribute('aria-hidden', 'false');
        document.body.classList.add('xpc-theme-modal-open');
    }

    function closeWhatsappDialog() {
        var overlay = document.getElementById('xpc-wa-overlay');
        if (!overlay) return;
        overlay.classList.remove('xpc-open');
        overlay.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('xpc-theme-modal-open');
    }

    // 0812... becomes 62812..., so Indonesian numbers can be typed the usual way.
    function normalizeWhatsapp(raw) {
        var digits = String(raw || '').replace(/\D/g, '');
        if (!digits) return '';
        if (digits.charAt(0) === '0') return '62' + digits.slice(1);
        if (digits.charAt(0) === '8') return '62' + digits;
        return digits;
    }

    function updateWhatsappPreview() {
        var overlay = document.getElementById('xpc-wa-overlay');
        if (!overlay) return;
        var digits = normalizeWhatsapp(overlay.querySelector('#xpc-wa-input').value);
        overlay.querySelector('#xpc-wa-preview').textContent = digits
            ? 'Judul/logo membuka https://wa.me/' + digits
            : 'Belum diisi: judul/logo mengarah ke Pterodactyl';
    }

    function saveWhatsapp() {
        var overlay = document.getElementById('xpc-wa-overlay');
        if (!overlay) return;
        var feedback = overlay.querySelector('#xpc-wa-feedback');
        var digits = normalizeWhatsapp(overlay.querySelector('#xpc-wa-input').value);
        if (digits && (digits.length < 8 || digits.length > 15)) {
            feedback.textContent = 'Nomor tidak valid. Gunakan 8 sampai 15 angka, contoh 081234567890.';
            return;
        }
        settings.whatsapp = digits;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        } catch (error) {
            feedback.textContent = 'Penyimpanan browser penuh atau diblokir.';
            return;
        }
        overlay.querySelector('#xpc-wa-input').value = digits;
        updateWhatsappPreview();
        feedback.textContent = digits
            ? 'Tersimpan. Judul/logo akan membuka WhatsApp ke ' + digits + '.'
            : 'Nomor dihapus. Judul/logo kembali mengarah ke Pterodactyl.';
    }

    function fixFileManagerControls() {
        var onFiles = isFilesPage();
        document.body.classList.toggle('xpc-files-page', onFiles && !document.body.classList.contains('skin-blue'));
        if (!onFiles) return;

        var controls = document.querySelectorAll('#app button, #app [role="button"], #app a[role="button"]');
        Array.prototype.forEach.call(controls, function (control) {
            var label = [control.innerText, control.textContent, control.getAttribute('aria-label'), control.getAttribute('title')]
                .filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
            if (!/\bupload\b|\bunggah\b/i.test(label)) return;
            control.classList.add('xpc-native-upload-control');
        });
    }

    // Pterodactyl 1.x renders file rows using CSS-module names such as
    // "style_file_row__abc123". Mark those exact rows so the comic card CSS
    // does not have to guess at generic flex containers or alter toolbar layout.
    function markFileManagerElements() {
        if (!isFilesPage() || document.body.classList.contains('skin-blue')) return;
        var root = document.getElementById('app');
        if (!root) return;

        var rows = root.querySelectorAll('[class*="file_row"], [class*="file-row"]');
        var fileListParents = [];
        Array.prototype.forEach.call(rows, function (row) {
            row.classList.add('xpc-file-row');
            var details = row.querySelector('[class*="details"]');
            if (details) details.classList.add('xpc-file-details');
            // The parent containing the repeated file rows is the full list area.
            // Mark that existing React node instead of inserting a wrapper (which
            // could disturb React's DOM reconciliation).
            var listParent = row.parentElement;
            if (listParent && fileListParents.indexOf(listParent) === -1) {
                fileListParents.push(listParent);
            }
        });
        fileListParents.forEach(function (parent) {
            var directRows = parent.querySelectorAll(':scope > [class*="file_row"], :scope > [class*="file-row"]');
            if (directRows.length >= 2) parent.classList.add('xpc-file-list-panel');
        });

        // Breadcrumbs contain the fixed "home / container" trail in Pterodactyl.
        // Give only that breadcrumb strip a light paper surface for contrast on wallpapers.
        Array.prototype.forEach.call(root.querySelectorAll('a'), function (link) {
            if ((link.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase() !== 'container') return;
            var parent = link.parentElement;
            if (!parent || !/\bhome\b/i.test(parent.textContent || '') || !parent.querySelector('span')) return;
            parent.classList.add('xpc-file-breadcrumb');
        });

        // Action area is a CSS-module class in the stock FileManagerContainer.
        Array.prototype.forEach.call(root.querySelectorAll('[class*="manager_actions"]'), function (node) {
            node.classList.add('xpc-file-actions');
        });
    }

    function markServerWidgets() {
        var onServerPage = isServerPage();
        document.body.classList.toggle('xpc-server-page', onServerPage && !document.body.classList.contains('skin-blue'));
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
        softenGreyPanels();
        fixFileManagerControls();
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
            '    <section class="xpc-theme-section"><h3>Warna utama</h3><p>Pilih warna untuk navbar, sidebar, tombol, dan elemen aktif.</p>',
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
            '    <section class="xpc-theme-section"><h3>Background semua halaman</h3><p>Foto ini ditampilkan di halaman login, daftar server, dan halaman dalam server.</p>',
            '      <label class="xpc-file-picker"><input type="file" id="xpc-background-file" accept="image/png,image/jpeg,image/webp"><span class="xpc-file-icon">▧</span><span><strong>Pilih foto background</strong><small>JPG, PNG, WEBP · maksimal 8 MB</small></span></label>',
            '      <div class="xpc-theme-preview" id="xpc-background-preview"><span>Belum ada foto dipilih</span></div>',
            '      <button type="button" class="xpc-theme-clear" id="xpc-background-clear">Hapus foto background</button>',
            '    </section>',
            '    <section class="xpc-theme-section"><h3>Logo halaman login</h3><p>Upload logo/icon untuk ditampilkan di bagian depan halaman login dan favicon panel.</p>',
            '      <label class="xpc-file-picker"><input type="file" id="xpc-logo-file" accept="image/png,image/jpeg,image/webp"><span class="xpc-file-icon">✦</span><span><strong>Pilih logo</strong><small>PNG transparan disarankan · maksimal 3 MB</small></span></label>',
            '      <div class="xpc-logo-preview" id="xpc-logo-preview"><span>Belum ada logo dipilih</span></div>',
            '      <button type="button" class="xpc-theme-clear" id="xpc-logo-clear">Hapus logo</button>',
            '    </section>',
            '    <p class="xpc-theme-note">Foto, logo, dan warna tersimpan di browser/perangkat admin ini. Semuanya diterapkan pada halaman login, daftar server, dan halaman server di browser yang sama. Belum tersinkron ke perangkat atau browser pengguna lain.</p>',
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
        bindImagePicker(overlay, '#xpc-background-file', 'background', 8 * 1024 * 1024);
        bindImagePicker(overlay, '#xpc-logo-file', 'logo', 3 * 1024 * 1024);

        overlay.querySelector('#xpc-background-clear').addEventListener('click', function () {
            settings.wallpaper = '';
            selectedFileName = '';
            overlay.querySelector('#xpc-background-file').value = '';
            updatePreview();
            applySettings();
            feedback('Background akan dihapus setelah disimpan.');
        });
        overlay.querySelector('#xpc-logo-clear').addEventListener('click', function () {
            settings.logo = '';
            selectedLogoName = '';
            overlay.querySelector('#xpc-logo-file').value = '';
            updatePreview();
            applySettings();
            feedback('Logo akan dihapus setelah disimpan.');
        });
        overlay.querySelector('#xpc-theme-save').addEventListener('click', function () {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
                settingsSnapshot = cloneSettings();
                applySettings();
                feedback('Tampilan dan logo berhasil disimpan di browser ini.');
            } catch (error) {
                feedback('Penyimpanan browser penuh. Gunakan foto/logo yang lebih kecil atau hapus file lama.');
            }
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && overlay.classList.contains('xpc-open')) closeSettings();
        });
        syncControls();
    }

    function cloneSettings() {
        return { accent: settings.accent, gradient: settings.gradient, wallpaper: settings.wallpaper, logo: settings.logo, whatsapp: settings.whatsapp };
    }

    function feedback(message) {
        var target = document.getElementById('xpc-theme-feedback');
        if (target) target.textContent = message;
    }

    function bindImagePicker(overlay, selector, kind, maxBytes) {
        overlay.querySelector(selector).addEventListener('change', function (event) {
            var file = event.target.files && event.target.files[0];
            if (!file) return;
            var message = kind === 'logo' ? 'logo' : 'foto background';
            if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
                feedback('Format ' + message + ' tidak didukung. Gunakan JPG, PNG, atau WEBP.');
                event.target.value = '';
                return;
            }
            if (file.size > maxBytes) {
                feedback('Ukuran ' + message + ' terlalu besar. Batas maksimal ' + (kind === 'logo' ? '3 MB.' : '8 MB.'));
                event.target.value = '';
                return;
            }
            processImage(file, kind).then(function (dataUrl) {
                if (kind === 'logo') {
                    settings.logo = dataUrl;
                    selectedLogoName = file.name;
                } else {
                    settings.wallpaper = dataUrl;
                    selectedFileName = file.name;
                }
                updatePreview();
                applySettings();
                feedback((kind === 'logo' ? 'Logo' : 'Background') + ' siap. Tekan “Simpan tampilan” untuk menyimpan.');
            }).catch(function () {
                feedback('File gagal diproses. Coba pilih gambar lain.');
            });
        });
    }

    function processImage(file, kind) {
        return new Promise(function (resolve, reject) {
            var reader = new FileReader();
            reader.onerror = reject;
            reader.onload = function () {
                var image = new Image();
                image.onerror = reject;
                image.onload = function () {
                    var maxDimension = kind === 'logo' ? 512 : 1920;
                    var ratio = Math.min(1, maxDimension / Math.max(image.width, image.height));
                    var canvas = document.createElement('canvas');
                    canvas.width = Math.max(1, Math.round(image.width * ratio));
                    canvas.height = Math.max(1, Math.round(image.height * ratio));
                    var context = canvas.getContext('2d');
                    if (!context) return reject(new Error('Canvas tidak tersedia'));
                    if (kind !== 'logo') {
                        context.fillStyle = '#ffffff';
                        context.fillRect(0, 0, canvas.width, canvas.height);
                    }
                    context.drawImage(image, 0, 0, canvas.width, canvas.height);
                    var result = kind === 'logo' ? canvas.toDataURL('image/webp', 0.9) : canvas.toDataURL('image/jpeg', 0.78);
                    if (!result || result === 'data:,') return reject(new Error('Gambar tidak dapat dikompres'));
                    resolve(result);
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
        var logoPreview = overlay.querySelector('#xpc-logo-preview');
        if (settings.logo) {
            logoPreview.innerHTML = '<img src="' + settings.logo + '" alt="Preview logo"><span>' + escapeText(selectedLogoName || 'Logo tersimpan') + '</span>';
        } else {
            logoPreview.innerHTML = '<span>Belum ada logo dipilih</span>';
        }
    }

    function escapeText(value) {
        return String(value).replace(/[&<>"']/g, function (char) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char];
        });
    }

    function openSettings() {
        createSettingsPanel();
        settingsSnapshot = cloneSettings();
        selectedFileName = '';
        selectedLogoName = '';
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
            settings = {
                accent: settingsSnapshot.accent,
                gradient: settingsSnapshot.gradient,
                wallpaper: settingsSnapshot.wallpaper,
                logo: settingsSnapshot.logo,
                whatsapp: settingsSnapshot.whatsapp
            };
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
        item.innerHTML = '<a href="#xpc-comic-theme" aria-label="Pengaturan background dan tema"><i class="fa fa-picture-o" aria-hidden="true"></i><span>Background &amp; Theme</span><small>FOTO, LOGO & WARNA</small></a>';
        item.addEventListener('click', function (event) {
            event.preventDefault();
            openSettings();
        });
        menu.appendChild(item);
        createSettingsPanel();

        var waItem = document.createElement('li');
        waItem.className = 'xpc-theme-menu-item';
        waItem.innerHTML = '<a href="#xpc-whatsapp-link" aria-label="Link WhatsApp"><i class="fa fa-whatsapp" aria-hidden="true"></i><span>Link WhatsApp</span><small>NOMOR TUJUAN LOGO</small></a>';
        waItem.addEventListener('click', function (event) {
            event.preventDefault();
            openWhatsappDialog();
        });
        menu.appendChild(waItem);
    }

    function refresh() {
        applySettings();
        addAdminMenu();
        markServerWidgets();
        if (!isServerPage()) removeServerMenu();
        markClientTopbar();
        fixFileManagerControls();
        markFileManagerElements();
        fixButtonContrast();
        if (!document.body.classList.contains('skin-blue')) applyBrandLogo();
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
    window.addEventListener('resize', refresh);
    document.addEventListener('click', handleBrandClick, true);
}());

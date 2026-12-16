/* Alamat (hash) per halaman: #/home, #/starred, #/base/ID/TABEL, dll. Mendukung tombol Back/Forward, refresh, dan tautan langsung. */
'use strict';

  // Hash dipakai (bukan /path) karena GitHub Pages tidak punya aturan pengalihan: memuat ulang /starred akan 404.
  const ROUTER = { enabled: false, applying: false, pending: '' };
  const ROUTE_TO_FILTER = { home: 'all', starred: 'starred', shared: 'shared', templates: 'templates', analisis: 'analytics' };
  const FILTER_TO_ROUTE = { all: 'home', starred: 'starred', shared: 'shared', templates: 'templates', analytics: 'analytics' };
  const enc = encodeURIComponent;
  const dec = v => { try { return decodeURIComponent(v); } catch { return v; } };

  // Tautan langsung yang dibuka sebelum login selesai disimpan dulu.
  (function captureInitialRoute() {
    const h = location.hash;
    if (h && h !== '#' && h !== '#/') ROUTER.pending = h;
  })();

  function currentRoute() {
    const vis = id => !document.getElementById(id)?.classList.contains('hidden');
    if (vis('screen-base')) return '#/base/' + enc(state.activeBaseId || '') + '/' + enc(state.activeTableId || '');
    if (vis('screen-home')) {
      if (state.activeWorkspaceFilter && state.activeWorkspaceFilter !== 'ALL') return '#/workspace/' + enc(state.activeWorkspaceFilter);
      return '#/' + (FILTER_TO_ROUTE[state.homeFilter] || 'home');
    }
    if (vis('screen-footer-page')) return '#/halaman/' + enc(currentFooterSlug || 'firetable-platform');
    return '';
  }

  function syncRoute(replace = false) {
    if (!ROUTER.enabled || ROUTER.applying) return;
    const route = currentRoute();
    const cur = location.hash === '#' ? '' : location.hash;
    if (route === cur) return;
    const url = route || (location.pathname + location.search);
    try {
      history[replace ? 'replaceState' : 'pushState'](null, '', url);
    } catch {
      try { location.hash = route; } catch {}
    }
  }

  function showHomeScreen() {
    saveState();
    switchScreen('screen-home');
    renderHomeDashboard();
  }

  function navigateTo(hash) {
    const parts = String(hash || '').replace(/^#\/?/, '').split('/').map(dec);
    const head = parts[0] || '';
    const authed = Boolean(isVerifiedUser(firebaseAuth?.currentUser) && state.isAuthenticated);
    ROUTER.applying = true;
    try {
      if (head === 'halaman') {
        openFooterSubpage(parts[1] || 'firetable-platform');
      } else if (!head) {
        switchScreen('screen-landing');
      } else if (!authed) {
        ROUTER.pending = hash;            // dipakai setelah login berhasil
        switchScreen('screen-landing');
      } else if (head === 'base') {
        const base = state.bases.find(b => b.id === parts[1]);
        if (!base) {
          state.activeWorkspaceFilter = 'ALL'; state.homeFilter = 'all';
          showHomeScreen();
          showToast('Base tidak ditemukan atau Anda tidak memiliki akses.');
        } else {
          openBase(base.id);
          const table = base.tables.find(t => t.id === parts[2]);
          if (table) { state.activeTableId = table.id; renderBaseEditor(); }
          if (parts[3]) focusRecord(parts[3]);
        }
      } else if (head === 'analisis' || head === 'analytics') {
        openAnalyticsScreen();
      } else if (head === 'workspace') {
        const ws = state.workspaces.find(w => w.id === parts[1]);
        state.activeWorkspaceFilter = ws ? ws.id : 'ALL';
        state.homeFilter = 'all';
        showHomeScreen();
        if (!ws) showToast('Workspace tidak ditemukan atau Anda tidak memiliki akses.');
      } else {
        state.activeWorkspaceFilter = 'ALL';
        state.homeFilter = ROUTE_TO_FILTER[head] || 'all';
        showHomeScreen();
      }
    } finally {
      ROUTER.applying = false;
    }
    syncRoute(true);                      // rapikan alamat sesuai hasil akhir
  }

  // Dipanggil setelah login berhasil dan data dimuat.
  function routeAfterLogin() {
    ROUTER.enabled = true;
    const target = ROUTER.pending || location.hash;
    ROUTER.pending = '';
    if (target && target !== '#' && target !== '#/') navigateTo(target);
    else { enterWorkspace(); syncRoute(false); }
  }

  // Dipanggil saat status login sudah jelas tetapi pengguna belum masuk.
  function routerReady() {
    ROUTER.enabled = true;
    if (ROUTER.pending.startsWith('#/halaman/')) {
      const h = ROUTER.pending;
      ROUTER.pending = '';
      navigateTo(h);
    } else {
      syncRoute(true);
    }
  }

  window.addEventListener('hashchange', () => {
    if (!ROUTER.enabled || ROUTER.applying) return;
    const h = location.hash === '#' ? '' : location.hash;
    if (h === currentRoute()) return;
    navigateTo(h);
  });

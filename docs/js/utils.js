/* Fungsi bantu: undo, escape HTML, format Rupiah, dan lainnya. */
'use strict';

  // Riwayat Undo/Redo dicatat otomatis oleh saveState() (lihat editing.js); fungsi ini dipertahankan agar kode lama tetap berjalan.
  function pushUndo() {}

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatRupiah(val) {
    const num = Number(val) || 0;
    return 'Rp ' + num.toLocaleString('id-ID');
  }

  function nowTimestamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl border border-slate-700 transition-opacity duration-300';
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 2800);
  }

  function getActiveBase() {
    return state.bases.find(b => b.id === state.activeBaseId) || state.bases[0];
  }

  function getActiveTable() {
    const base = getActiveBase();
    return base.tables.find(t => t.id === state.activeTableId) || base.tables[0];
  }

  function getWorkspaceForBase(base) {
    if (!base) return state.workspaces[0];
    return state.workspaces.find(w => w.id === base.workspaceId) || state.workspaces[0];
  }

  function getCurrentUserRole(workspace) {
    const ws = workspace || state.workspaces[0];
    if (!ws) return 'Creator';
    const currentEmail = String(state.user?.email || '').trim().toLowerCase();
    if (!currentEmail || currentEmail === String(ws.ownerEmail || '').trim().toLowerCase()) {
      return 'Creator';
    }
    const found = (ws.members || []).find(m => String(m.email || '').trim().toLowerCase() === currentEmail);
    return found ? found.role : 'Read only';
  }

  function canConfigureBase(role) { return role === 'Creator'; }
  function canCustomizeBase(role) { return role === 'Creator' || role === 'Editor'; }   // ikon & warna
  function canRenameBase(role) { return role === 'Creator'; }                            // nama base & workspace
  function canEditRecords(role) { return role === 'Creator' || role === 'Editor'; }
  function canAddComment(role) { return role === 'Creator' || role === 'Editor' || role === 'Commenter'; }

  function renderBaseIconGraphic(base, sizeClass = 'w-5 h-5') {
    const iconId = base?.icon || 'initials';
    const found = BASE_ICONS_50.find(ic => ic.id === iconId);
    if (!found || found.id === 'initials' || !found.path) {
      return `<span>${esc((base?.name || 'FT').slice(0, 2).toUpperCase())}</span>`;
    }
    return `<svg class="${sizeClass}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">${found.path}</svg>`;
  }

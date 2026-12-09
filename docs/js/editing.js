/* Riwayat perubahan (Undo/Redo otomatis per base) dan simpan manual (Ctrl+S). */
'use strict';

  // Riwayat dicatat otomatis setiap saveState(): jika isi sebuah base berbeda dari catatan terakhir,
  // keadaan sebelumnya masuk ke tumpukan Undo. Dengan cara ini semua jenis perubahan tercakup
  // tanpa harus memanggil pushUndo() di setiap tempat.
  const HISTORY = { snap: {}, undo: {}, redo: {}, applying: false };
  const HISTORY_LIMIT = 40;

  function snapOf(base) {
    return JSON.stringify(base, (k, v) => (k === '_rev' ? undefined : v));
  }

  function historyReset() {
    HISTORY.snap = {}; HISTORY.undo = {}; HISTORY.redo = {};
    (state.bases || []).forEach(b => { HISTORY.snap[b.id] = snapOf(b); });
  }

  // Dipanggil saat perubahan datang dari anggota lain: bukan perubahan Anda, jadi tidak bisa di-undo.
  function historyAdopt(base) {
    HISTORY.snap[base.id] = snapOf(base);
    HISTORY.undo[base.id] = [];
    HISTORY.redo[base.id] = [];
  }

  function historyRecord() {
    if (HISTORY.applying || !state?.bases) return;
    const present = new Set();
    state.bases.forEach(b => {
      present.add(b.id);
      const now = snapOf(b);
      const prev = HISTORY.snap[b.id];
      if (prev === undefined) { HISTORY.snap[b.id] = now; return; }
      if (now === prev) return;
      const stack = HISTORY.undo[b.id] || (HISTORY.undo[b.id] = []);
      stack.push(prev);
      if (stack.length > HISTORY_LIMIT) stack.shift();
      HISTORY.redo[b.id] = [];
      HISTORY.snap[b.id] = now;
    });
    Object.keys(HISTORY.snap).forEach(id => {
      if (!present.has(id)) { delete HISTORY.snap[id]; delete HISTORY.undo[id]; delete HISTORY.redo[id]; }
    });
  }

  function historyStep(dir) {
    const base = getActiveBase();
    if (!base) return;
    if (!canEditRecords(getCurrentUserRole(getWorkspaceForBase(base)))) {
      return showToast('Role Anda tidak dapat membatalkan atau mengulang perubahan.');
    }
    historyRecord();                                  // catat dulu perubahan yang belum tercatat
    const from = dir === 'undo' ? HISTORY.undo : HISTORY.redo;
    const to = dir === 'undo' ? HISTORY.redo : HISTORY.undo;
    const stack = from[base.id] || [];
    if (!stack.length) return showToast(dir === 'undo' ? 'Tidak ada perubahan untuk di-undo' : 'Tidak ada perubahan untuk di-redo');

    const target = stack.pop();
    (to[base.id] || (to[base.id] = [])).push(HISTORY.snap[base.id]);
    const restored = JSON.parse(target);
    restored._rev = base._rev;
    restored.id = base.id;
    restored.workspaceId = base.workspaceId;
    const idx = state.bases.findIndex(b => b.id === base.id);
    state.bases[idx] = restored;
    HISTORY.snap[base.id] = snapOf(restored);

    if (!restored.tables.some(t => t.id === state.activeTableId)) {
      state.activeTableId = (restored.tables.find(t => !t.hidden) || restored.tables[0])?.id || '';
    }
    HISTORY.applying = true;
    try { saveState(); } finally { HISTORY.applying = false; }
    renderBaseEditor();
    showToast(dir === 'undo' ? 'Perubahan dibatalkan (Undo)' : 'Perubahan diulang (Redo)');
  }

  // Menyimpan seketika (Ctrl+S / tombol Simpan). Perubahan biasanya tersimpan otomatis dalam <1 detik.
  async function manualSave() {
    if (!firebaseAuth?.currentUser || !state.isAuthenticated) return showToast('Masuk terlebih dahulu untuk menyimpan.');
    const el = document.activeElement;
    if (el && el !== document.body && typeof el.blur === 'function' && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) {
      el.blur();                                      // memastikan isi sel yang sedang diketik ikut tersimpan
      await new Promise(r => setTimeout(r, 0));
    }
    saveState();
    showToast('Menyimpan…');
    const res = await flushCloudSync();
    showToast(res.ok ? 'Tersimpan ke cloud ✓' : 'Gagal menyimpan. Periksa koneksi atau peran Anda.');
  }

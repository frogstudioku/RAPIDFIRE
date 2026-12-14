/* Menu opsi baris (klik tombol ⋮ di kolom nomor, atau klik kanan pada baris). */
'use strict';

  const ROW_MENU = { recId: null };

  function rowMenuEl() {
    let el = document.getElementById('row-context-menu');
    if (!el) {
      el = document.createElement('div');
      el.id = 'row-context-menu';
      el.className = 'row-menu hidden';
      el.setAttribute('role', 'menu');
      document.body.appendChild(el);
    }
    return el;
  }

  const ROW_ICONS = {
    ai: '<circle cx="12" cy="12" r="9" stroke-dasharray="2.5 3"/>',
    up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    down: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
    dup: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>',
    tpl: '<path d="M12 3l8 8-7 7a2 2 0 01-3 0l-5-5a2 2 0 010-3z"/><path d="M9 11l4 4"/>',
    expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
    comment: '<path d="M21 12a8 8 0 01-11.5 7.2L4 20l1-4.5A8 8 0 1121 12z"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1-1"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'
  };
  const rowIcon = k => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ROW_ICONS[k]}</svg>`;

  function openRowMenu(recId, x, y) {
    const base = getActiveBase(), tbl = getActiveTable();
    if (!base || !tbl || !tbl.records.some(r => r.id === recId)) return;
    const role = getCurrentUserRole(getWorkspaceForBase(base));
    const canEdit = canEditRecords(role), canCmt = canAddComment(role);
    ROW_MENU.recId = recId;
    const item = (op, icon, label, opts = {}) => {
      const off = opts.disabled ? ' disabled' : '';
      return `<button type="button" role="menuitem" data-action="row-menu-op" data-op="${op}" data-rec-id="${esc(recId)}" class="row-menu-item${opts.danger ? ' row-menu-danger' : ''}"${off}>${rowIcon(icon)}<span>${label}</span></button>`;
    };
    const el = rowMenuEl();
    el.className = 'row-menu' + (state.darkMode ? ' row-menu-dark' : '');
    el.innerHTML = [
      item('ai', 'ai', 'Ask Core AI'),
      '<div class="row-menu-sep"></div>',
      item('above', 'up', 'Insert record above', { disabled: !canEdit }),
      item('below', 'down', 'Insert record below', { disabled: !canEdit }),
      '<div class="row-menu-sep"></div>',
      item('duplicate', 'dup', 'Duplicate record', { disabled: !canEdit }),
      item('template', 'tpl', 'Apply template', { disabled: !canEdit }),
      item('expand', 'expand', 'Expand record'),
      '<div class="row-menu-sep"></div>',
      item('comment', 'comment', 'Add comment', { disabled: !canCmt }),
      item('copyurl', 'link', 'Copy record URL'),
      item('send', 'mail', 'Send record'),
      '<div class="row-menu-sep"></div>',
      item('delete', 'trash', 'Delete record', { danger: true, disabled: !canEdit })
    ].join('');
    el.style.visibility = 'hidden';
    el.classList.remove('hidden');
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = Math.max(8, Math.min(x, window.innerWidth - w - 8)) + 'px';
    el.style.top = Math.max(8, Math.min(y, window.innerHeight - h - 8)) + 'px';
    el.style.visibility = '';
    document.querySelectorAll('tr[data-rec-row].row-active').forEach(r => r.classList.remove('row-active'));
    document.querySelector(`tr[data-rec-row="${CSS.escape(recId)}"]`)?.classList.add('row-active');
  }

  function closeRowMenu() {
    const el = document.getElementById('row-context-menu');
    if (el) el.classList.add('hidden');
    document.querySelectorAll('tr[data-rec-row].row-active').forEach(r => r.classList.remove('row-active'));
    ROW_MENU.recId = null;
  }

  function blankRecord(tbl) {
    const rec = { id: 'r-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), _createdAt: nowTimestamp(), _comments: [] };
    tbl.fields.forEach(f => {
      if (f.type === 'text') rec[f.id] = `Item Baru ${tbl.records.length + 1}`;
      else if (f.type === 'select' && f.options?.length) rec[f.id] = f.options[0].label;
      else if (f.type === 'collaborator') rec[f.id] = state.user.name;
      else if (f.type === 'checkbox') rec[f.id] = false;
    });
    return rec;
  }

  function commitRowChange(label, toast) {
    const base = getActiveBase();
    saveState();
    syncBaseToGoogleDrive(base.id, label);
    renderBaseEditor();
    if (toast) showToast(toast);
  }

  function recordText(rec, tbl) {
    return tbl.fields.map(f => {
      let v = rec[f.id];
      if (f.type === 'formula') v = evaluateFormula(f.formula, rec, tbl, f);
      if (Array.isArray(v)) v = v.map(x => (x && x.name) || x).join(', ');
      return `${f.name}: ${v === undefined || v === null ? '' : v}`;
    }).join('\n');
  }

  function rowMenuOp(op, recId) {
    closeRowMenu();
    const base = getActiveBase(), tbl = getActiveTable();
    const idx = tbl.records.findIndex(r => r.id === recId);
    if (idx < 0) return;
    const rec = tbl.records[idx];
    const role = getCurrentUserRole(getWorkspaceForBase(base));
    const needEdit = ['above', 'below', 'duplicate', 'template', 'delete'];
    if (needEdit.includes(op) && !canEditRecords(role)) return showToast('Role Anda tidak memiliki izin menambah baris');

    if (op === 'above' || op === 'below') {
      tbl.records.splice(op === 'above' ? idx : idx + 1, 0, blankRecord(tbl));
      return commitRowChange(`Tambah baris baru di "${tbl.name}"`, 'Baris baru ditambahkan');
    }
    if (op === 'duplicate') {
      const copy = JSON.parse(JSON.stringify(rec));
      copy.id = 'r-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      copy._createdAt = nowTimestamp(); copy._comments = [];
      tbl.records.splice(idx + 1, 0, copy);
      return commitRowChange(`Duplikat baris di "${tbl.name}"`, 'Record duplicated');
    }
    if (op === 'delete') {
      tbl.records.splice(idx, 1);
      return commitRowChange(`Hapus baris di "${tbl.name}"`, 'Baris dihapus');
    }
    if (op === 'comment') return openRowCommentsModal(recId);
    if (op === 'ai') {
      const drw = document.getElementById('omni-ai-drawer');
      if (drw) { drw.classList.remove('hidden'); if (typeof applyBaseTheme === 'function') applyBaseTheme(); }
      const inp = document.getElementById('omni-drawer-input');
      if (inp) { inp.value = tr('Summarize this record:') + ' ' + recordText(getActiveTable().records.find(r => r.id === recId), getActiveTable()).slice(0, 300); inp.focus(); }
      return;
    }
    if (op === 'expand') return openExpandRecord(recId);
    if (op === 'template') return openApplyTemplate(recId);
    if (op === 'copyurl') {
      const url = location.href.split('#')[0] + '#/base/' + encodeURIComponent(base.id) + '/' + encodeURIComponent(tbl.id) + '/' + encodeURIComponent(recId);
      const ok = () => showToast('Record URL copied');
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(ok, () => window.prompt('Copy this URL:', url));
      else window.prompt('Copy this URL:', url);
      return;
    }
    if (op === 'send') {
      const subject = `${base.name} / ${tbl.name}`;
      location.href = 'mailto:?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(recordText(rec, tbl));
      return;
    }
  }

  // ---- Expand record: semua kolom satu baris dalam satu jendela ----
  function openExpandRecord(recId) {
    const base = getActiveBase(), tbl = getActiveTable();
    const rec = tbl.records.find(r => r.id === recId);
    if (!rec) return;
    const canEdit = canEditRecords(getCurrentUserRole(getWorkspaceForBase(base)));
    const simple = { text: 'text', email: 'email', url: 'url', phone: 'tel', number: 'number', currency: 'number', date: 'date', longtext: 'textarea' };
    const rows = tbl.fields.map(f => {
      const val = rec[f.id];
      let input;
      if (canEdit && simple[f.type] === 'textarea') input = `<textarea data-expand-field="${esc(f.id)}" rows="4" class="expand-input">${esc(val ?? '')}</textarea>`;
      else if (canEdit && simple[f.type]) input = `<input data-expand-field="${esc(f.id)}" type="${simple[f.type]}" value="${esc(val ?? '')}" class="expand-input">`;
      else if (canEdit && (f.type === 'select' || f.type === 'collaborator')) {
        const opts = f.type === 'select' ? (f.options || []).map(o => o.label) : COLLABORATORS;
        input = `<select data-expand-field="${esc(f.id)}" class="expand-input"><option value=""></option>${opts.map(o => `<option value="${esc(o)}" ${val === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
      } else if (canEdit && f.type === 'checkbox') input = `<input data-expand-field="${esc(f.id)}" data-kind="checkbox" type="checkbox" ${val ? 'checked' : ''}>`;
      else input = `<div class="expand-readonly">${renderCellDisplay(rec, f, tbl) || '<span class="opacity-50">—</span>'}</div>`;
      return `<div class="expand-row"><label class="expand-label">${esc(f.name)}</label>${input}</div>`;
    }).join('');
    openModal(`
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold">Expand record</h3>
          <button type="button" data-action="close-modal" class="text-slate-400 cursor-pointer" aria-label="Close">✕</button>
        </div>
        <div class="expand-grid">${rows}</div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-action="close-modal" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
          ${canEdit ? `<button type="button" data-action="save-expand-record" data-rec-id="${esc(recId)}" class="px-4 py-2 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Save Changes</button>` : ''}
        </div>
      </div>`);
  }

  function saveExpandRecord(recId) {
    const base = getActiveBase(), tbl = getActiveTable();
    const rec = tbl.records.find(r => r.id === recId);
    if (!rec) return;
    document.querySelectorAll('#modal-content [data-expand-field]').forEach(el => {
      const f = tbl.fields.find(x => x.id === el.dataset.expandField);
      if (!f) return;
      if (el.dataset.kind === 'checkbox') rec[f.id] = el.checked;
      else if (el.type === 'number') rec[f.id] = el.value === '' ? '' : Number(el.value);
      else rec[f.id] = el.value;
    });
    rec._modifiedAt = nowTimestamp();
    closeModal();
    commitRowChange(`Ubah baris di "${tbl.name}"`, 'Perubahan disimpan');
  }

  // ---- Apply template: salin nilai dari baris lain ke baris ini ----
  function openApplyTemplate(recId) {
    const tbl = getActiveTable();
    const titleField = tbl.fields.find(f => f.type === 'text') || tbl.fields[0];
    const others = tbl.records.filter(r => r.id !== recId);
    openModal(`
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold">Apply template</h3>
          <button type="button" data-action="close-modal" class="text-slate-400 cursor-pointer" aria-label="Close">✕</button>
        </div>
        <p class="text-xs text-slate-500">Pick a row to copy its values into this record. Comments are not copied.</p>
        <div class="max-h-72 overflow-y-auto space-y-1">
          ${others.length ? others.map((r, i) => `<button type="button" data-action="apply-template-row" data-rec-id="${esc(recId)}" data-src-id="${esc(r.id)}" class="w-full text-left px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs cursor-pointer">${i + 1}. ${esc(titleField ? (r[titleField.id] || r.id) : r.id)}</button>`).join('') : '<div class="text-xs text-slate-400">No other rows in this table.</div>'}
        </div>
      </div>`);
  }

  function applyTemplateRow(recId, srcId) {
    const tbl = getActiveTable();
    const rec = tbl.records.find(r => r.id === recId), src = tbl.records.find(r => r.id === srcId);
    if (!rec || !src) return;
    tbl.fields.forEach(f => { if (f.type !== 'formula') rec[f.id] = JSON.parse(JSON.stringify(src[f.id] ?? '')); });
    rec._modifiedAt = nowTimestamp();
    closeModal();
    commitRowChange(`Ubah baris di "${tbl.name}"`, 'Template applied');
  }

  // Tautan record (#/base/ID/TABEL/ID-BARIS): gulir dan sorot barisnya.
  function focusRecord(recId) {
    if (!recId) return;
    setTimeout(() => {
      const tr = document.querySelector(`#base-data-canvas tr[data-rec-row="${CSS.escape(recId)}"]`);
      if (!tr) return;
      tr.scrollIntoView({ block: 'center' });
      tr.classList.add('row-flash');
      setTimeout(() => tr.classList.remove('row-flash'), 2200);
    }, 60);
  }

  // klik di luar / Esc / gulir menutup menu; klik kanan pada baris membukanya
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#row-context-menu') && !e.target.closest('[data-action="open-row-menu"]')) closeRowMenu();
  }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeRowMenu(); });
  document.addEventListener('scroll', () => closeRowMenu(), true);
  window.addEventListener('resize', () => closeRowMenu());
  document.addEventListener('contextmenu', (e) => {
    const tr = e.target.closest && e.target.closest('#base-data-canvas tr[data-rec-row]');
    if (!tr || e.target.closest('input, textarea, select')) return;
    // Menu hanya untuk baris yang sudah dicentang
    if (!ROWSEL.ids.has(tr.dataset.recRow)) { closeRowMenu(); return; }
    e.preventDefault();
    openRowMenu(tr.dataset.recRow, e.clientX, e.clientY);
  });

  // =====================================================================
  // Pilih banyak baris (checkbox), pilih semua, dan aksi massal
  // =====================================================================
  const ROWSEL = { key: '', ids: new Set(), anchor: null };

  function visibleRowIds() {
    return [...document.querySelectorAll('#base-data-canvas tbody tr[data-rec-row]')].map(r => r.dataset.recRow);
  }

  function bulkBarEl() {
    let el = document.getElementById('row-bulk-bar');
    if (!el) {
      el = document.createElement('div');
      el.id = 'row-bulk-bar';
      el.className = 'bulk-bar hidden';
      (document.getElementById('screen-base') || document.body).appendChild(el);
    }
    return el;
  }

  // Sinkronkan tampilan dengan pilihan saat ini (dipanggil setelah setiap render tabel).
  function updateRowSelectionUI() {
    const base = getActiveBase(), tbl = getActiveTable();
    const key = base && tbl ? base.id + ':' + tbl.id : '';
    if (key !== ROWSEL.key) { ROWSEL.key = key; ROWSEL.ids.clear(); ROWSEL.anchor = null; }
    const ids = new Set(tbl ? tbl.records.map(r => r.id) : []);
    [...ROWSEL.ids].forEach(id => { if (!ids.has(id)) ROWSEL.ids.delete(id); });

    const canvas = document.getElementById('base-data-canvas');
    if (!canvas) return;
    canvas.classList.toggle('has-selection', ROWSEL.ids.size > 0);
    const rows = visibleRowIds();
    canvas.querySelectorAll('tbody tr[data-rec-row]').forEach(tr => {
      const on = ROWSEL.ids.has(tr.dataset.recRow);
      tr.classList.toggle('row-selected', on);
      const cb = tr.querySelector('.row-check');
      if (cb) cb.checked = on;
    });
    const all = canvas.querySelector('.row-check-all');
    if (all) {
      const n = rows.filter(id => ROWSEL.ids.has(id)).length;
      all.checked = rows.length > 0 && n === rows.length;
      all.indeterminate = n > 0 && n < rows.length;
    }
    const bar = bulkBarEl();
    if (!ROWSEL.ids.size) { bar.classList.add('hidden'); return; }
    const canEdit = canEditRecords(getCurrentUserRole(getWorkspaceForBase(base)));
    bar.className = 'bulk-bar' + (state.darkMode ? ' bulk-bar-dark' : '');
    bar.innerHTML = `
      <span class="bulk-count">${ROWSEL.ids.size} selected</span>
      ${canEdit ? `<button type="button" data-action="bulk-duplicate" class="bulk-btn">Duplicate</button>
      <button type="button" data-action="bulk-delete" class="bulk-btn bulk-danger">Delete</button>` : ''}
      <button type="button" data-action="bulk-clear" class="bulk-btn bulk-quiet">Clear selection</button>`;
  }

  function toggleRowSelect(recId, checked, shift) {
    if (shift && ROWSEL.anchor && ROWSEL.anchor !== recId) {
      const ids = visibleRowIds();
      const a = ids.indexOf(ROWSEL.anchor), z = ids.indexOf(recId);
      if (a >= 0 && z >= 0) {
        const [lo, hi] = a < z ? [a, z] : [z, a];
        ids.slice(lo, hi + 1).forEach(id => checked ? ROWSEL.ids.add(id) : ROWSEL.ids.delete(id));
      }
    } else {
      checked ? ROWSEL.ids.add(recId) : ROWSEL.ids.delete(recId);
    }
    ROWSEL.anchor = recId;
    updateRowSelectionUI();
  }

  function selectAllRows(checked) {
    visibleRowIds().forEach(id => checked ? ROWSEL.ids.add(id) : ROWSEL.ids.delete(id));
    updateRowSelectionUI();
  }

  function clearRowSelection() { ROWSEL.ids.clear(); ROWSEL.anchor = null; updateRowSelectionUI(); }

  function bulkDeleteRows() {
    const base = getActiveBase(), tbl = getActiveTable();
    if (!canEditRecords(getCurrentUserRole(getWorkspaceForBase(base)))) return showToast('Role Anda tidak memiliki izin menghapus baris');
    const n = ROWSEL.ids.size; if (!n) return;
    tbl.records = tbl.records.filter(r => !ROWSEL.ids.has(r.id));
    ROWSEL.ids.clear();
    saveState();
    syncBaseToGoogleDrive(base.id, `Hapus ${n} baris di "${tbl.name}"`);
    renderBaseEditor();
    showToast(`${n} rows deleted (Ctrl+Z to undo)`);
  }

  function bulkDuplicateRows() {
    const base = getActiveBase(), tbl = getActiveTable();
    if (!canEditRecords(getCurrentUserRole(getWorkspaceForBase(base)))) return showToast('Role Anda tidak memiliki izin menambah baris');
    const n = ROWSEL.ids.size; if (!n) return;
    const out = []; let seq = 0;
    tbl.records.forEach(r => {
      out.push(r);
      if (ROWSEL.ids.has(r.id)) {
        const c = JSON.parse(JSON.stringify(r));
        c.id = 'r-' + Date.now() + '-' + (seq++) + '-' + Math.random().toString(36).slice(2, 5);
        c._createdAt = nowTimestamp(); c._comments = [];
        out.push(c);
      }
    });
    tbl.records = out;
    ROWSEL.ids.clear();
    saveState();
    syncBaseToGoogleDrive(base.id, `Duplikat ${n} baris di "${tbl.name}"`);
    renderBaseEditor();
    showToast(`${n} rows duplicated`);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !ROWSEL.ids.size) return;
    if (document.getElementById('modal-backdrop') && !document.getElementById('modal-backdrop').classList.contains('hidden')) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !e.target.classList.contains('row-check')) return;
    clearRowSelection();
  });

  // =====================================================================
  // Seret baris (drag & drop) lewat pegangan ⋮⋮
  // =====================================================================
  const DRAG = { ids: [], over: null, after: false };

  function clearDragMarks() {
    document.querySelectorAll('#base-data-canvas tr.drop-before,#base-data-canvas tr.drop-after,#base-data-canvas tr.row-dragging')
      .forEach(t => t.classList.remove('drop-before', 'drop-after', 'row-dragging'));
  }

  // Hanya baris yang dipegang lewat grip yang boleh diseret.
  document.addEventListener('mousedown', (e) => {
    const grip = e.target.closest && e.target.closest('.row-grip');
    document.querySelectorAll('#base-data-canvas tr[draggable="true"]').forEach(t => t.removeAttribute('draggable'));
    if (!grip) return;
    if (typeof sortActive === 'function' && sortActive()) { showToast('Clear the column sort to reorder rows'); return; }
    const tr = grip.closest('tr[data-rec-row]');
    if (tr) tr.setAttribute('draggable', 'true');
  });

  document.addEventListener('dragstart', (e) => {
    const tr = e.target.closest && e.target.closest('#base-data-canvas tr[data-rec-row]');
    if (!tr) return;
    const base = getActiveBase();
    if (!base || !canEditRecords(getCurrentUserRole(getWorkspaceForBase(base)))) { e.preventDefault(); return; }
    const id = tr.dataset.recRow;
    DRAG.ids = ROWSEL.ids.has(id) ? visibleRowIds().filter(x => ROWSEL.ids.has(x)) : [id];
    DRAG.over = null;
    try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', DRAG.ids.join(',')); } catch (_) {}
    DRAG.ids.forEach(x => { const r = document.querySelector('#base-data-canvas tr[data-rec-row="' + x + '"]'); if (r) r.classList.add('row-dragging'); });
  });

  document.addEventListener('dragover', (e) => {
    if (!DRAG.ids.length) return;
    const tr = e.target.closest && e.target.closest('#base-data-canvas tr[data-rec-row]');
    if (!tr) return;
    e.preventDefault();
    const rc = tr.getBoundingClientRect();
    DRAG.after = e.clientY > rc.top + rc.height / 2;
    DRAG.over = tr.dataset.recRow;
    document.querySelectorAll('#base-data-canvas tr.drop-before,#base-data-canvas tr.drop-after').forEach(t => t.classList.remove('drop-before', 'drop-after'));
    tr.classList.add(DRAG.after ? 'drop-after' : 'drop-before');
  });

  function moveRows(ids, targetId, after) {
    const base = getActiveBase(), tbl = getActiveTable();
    if (!base || !tbl || !ids.length || ids.includes(targetId)) return false;
    const moving = tbl.records.filter(r => ids.includes(r.id));
    const rest = tbl.records.filter(r => !ids.includes(r.id));
    const ti = rest.findIndex(r => r.id === targetId);
    if (ti < 0) return false;
    rest.splice(ti + (after ? 1 : 0), 0, ...moving);
    const same = rest.every((r, i) => r === tbl.records[i]);
    if (same) return false;
    tbl.records = rest;
    saveState();
    syncBaseToGoogleDrive(base.id, `Urutkan ulang ${moving.length} baris di "${tbl.name}"`);
    renderBaseEditor();
    return true;
  }

  document.addEventListener('drop', (e) => {
    if (!DRAG.ids.length) return;
    e.preventDefault();
    const ids = DRAG.ids, over = DRAG.over, after = DRAG.after;
    DRAG.ids = []; clearDragMarks();
    if (over) moveRows(ids, over, after);
  });

  document.addEventListener('dragend', () => {
    DRAG.ids = []; clearDragMarks();
    document.querySelectorAll('#base-data-canvas tr[draggable="true"]').forEach(t => t.removeAttribute('draggable'));
  });

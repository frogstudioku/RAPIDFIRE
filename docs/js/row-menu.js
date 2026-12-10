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
    if (op === 'comment') return openRowCommentsModal ? openRowCommentsModal(recId) : document.querySelector(`[data-action="open-row-comments"][data-rec-id="${CSS.escape(recId)}"]`)?.click();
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
    e.preventDefault();
    openRowMenu(tr.dataset.recRow, e.clientX, e.clientY);
  });

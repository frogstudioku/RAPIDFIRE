/* Opsi select berwarna + Alphabetize, urut kolom A→Z, dan warna kolom. */
'use strict';

  const OPT_PALETTE = [
    '#dc2626', '#ea580c', '#f59e0b', '#eab308', '#84cc16', '#16a34a', '#059669', '#0d9488', '#0891b2', '#0284c7',
    '#2563eb', '#4f46e5', '#7c3aed', '#9333ea', '#c026d3', '#db2777', '#e11d48', '#9f1239', '#92400e', '#65a30d',
    '#1d4ed8', '#15803d', '#b45309', '#a21caf', '#0e7490', '#475569', '#78716c', '#9ca3af', '#0f172a', '#000000',
    '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#ec4899'
  ];
  // Urutan warna bawaan untuk opsi baru: sengaja selang-seling agar kontras.
  const OPT_DEFAULTS = ['#2563eb', '#f59e0b', '#16a34a', '#dc2626', '#7c3aed', '#0891b2', '#ea580c', '#db2777', '#65a30d', '#475569'];
  // Warna lama (kelas Tailwind) dipetakan ke warna pekat agar tetap kontras.
  const LEGACY_HEX = {
    'slate-200': '#64748b', 'amber-200': '#f59e0b', 'blue-200': '#2563eb', 'emerald-200': '#16a34a',
    'purple-200': '#7c3aed', 'rose-200': '#dc2626', 'orange-500': '#ea580c', 'green-600': '#15803d'
  };

  function optHex(o, idx) {
    if (o && o.hex) return o.hex;
    const m = o && o.bg && String(o.bg).match(/bg-([a-z]+-\d+)/);
    if (m && LEGACY_HEX[m[1]]) return LEGACY_HEX[m[1]];
    return OPT_DEFAULTS[(idx || 0) % OPT_DEFAULTS.length];
  }
  function textOn(hex) {
    const h = String(hex).replace('#', '');
    const r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 165 ? '#0f172a' : '#ffffff';
  }
  function pillHtml(field, label, small) {
    const opts = field.options || [];
    const i = opts.findIndex(o => o.label === label);
    const colored = field.colorCode !== false && i >= 0;
    const hex = colored ? optHex(opts[i], i) : '#e2e8f0';
    const cls = small ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]';
    return `<span class="inline-flex items-center rounded-full font-semibold ${cls}" style="background:${hex};color:${textOn(hex)}">${esc(label)}</span>`;
  }

  // ---------------------------------------------------------------- editor opsi
  const FOPT = { rows: [], color: true, drag: -1, open: -1 };
  const chevron = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';

  function foptInit(field) {
    FOPT.color = !field || field.colorCode !== false;
    FOPT.rows = ((field && field.options) || []).map((o, i) => ({ label: o.label, orig: o.label, hex: optHex(o, i) }));
    FOPT.open = -1;
    foptRender();
  }

  function foptRender() {
    const host = document.getElementById('fopt-editor');
    if (!host) return;
    host.innerHTML = `
      <div class="flex items-center justify-between mb-2">
        <label class="flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input type="checkbox" id="fopt-color-toggle" ${FOPT.color ? 'checked' : ''} class="accent-[#166ee1]">
          <span>Color-code options</span>
        </label>
        <button type="button" data-fopt="alpha" class="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold cursor-pointer">⇅ Alphabetize</button>
      </div>
      <div class="space-y-1.5">
        ${FOPT.rows.map((r, i) => `
          <div class="fopt-row" draggable="false" data-i="${i}">
            <span class="fopt-grip" data-fopt-grip="${i}" title="Drag to reorder">⋮⋮</span>
            ${FOPT.color ? `<button type="button" data-fopt="swatch" data-i="${i}" class="fopt-dot" style="background:${r.hex};color:${textOn(r.hex)}" aria-label="Pick color">${chevron}</button>` : ''}
            <input type="text" class="fopt-label" data-i="${i}" value="${esc(r.label)}" placeholder="Option name" translate="no">
            <button type="button" data-fopt="del" data-i="${i}" class="fopt-del" aria-label="Remove option">✕</button>
          </div>
          ${FOPT.color && FOPT.open === i ? `<div class="fopt-pal">${OPT_PALETTE.map(c => `<button type="button" data-fopt="pick" data-i="${i}" data-c="${c}" class="fopt-sw ${c === r.hex ? 'on' : ''}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>` : ''}
        `).join('')}
      </div>
      <button type="button" data-fopt="add" class="mt-2 px-2 py-1 rounded-lg text-[#166ee1] hover:bg-blue-50 text-xs font-semibold cursor-pointer">+ Add option</button>`;
    if (typeof translateDom === "function") { try { translateDom(host); } catch (_) { } }
  }

  function foptCollect() {
    const seen = new Set();
    const rows = FOPT.rows.map(r => ({ ...r, label: r.label.trim() }))
      .filter(r => r.label && !seen.has(r.label.toLowerCase()) && seen.add(r.label.toLowerCase()));
    return {
      colorCode: FOPT.color,
      renames: rows.filter(r => r.orig && r.orig !== r.label).map(r => [r.orig, r.label]),
      options: rows.map(r => ({ label: r.label, hex: r.hex, bg: '' }))
    };
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-fopt]');
    if (!b) return;
    e.stopPropagation();
    const i = Number(b.dataset.i);
    const k = b.dataset.fopt;
    if (k === 'alpha') FOPT.rows.sort((a, c) => a.label.localeCompare(c.label, undefined, { numeric: true, sensitivity: 'base' }));
    else if (k === 'add') { FOPT.rows.push({ label: '', orig: '', hex: OPT_DEFAULTS[FOPT.rows.length % OPT_DEFAULTS.length] }); }
    else if (k === 'del') { FOPT.rows.splice(i, 1); FOPT.open = -1; }
    else if (k === 'swatch') FOPT.open = FOPT.open === i ? -1 : i;
    else if (k === 'pick') { FOPT.rows[i].hex = b.dataset.c; FOPT.open = -1; }
    foptRender();
    if (k === 'add') document.querySelector('.fopt-row:last-child .fopt-label, #fopt-editor .fopt-row:last-of-type .fopt-label')?.focus();
  }, true);

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.classList && t.classList.contains('fopt-label')) FOPT.rows[Number(t.dataset.i)].label = t.value;
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'fopt-color-toggle') { FOPT.color = e.target.checked; FOPT.open = -1; foptRender(); }
  });

  // Seret untuk mengurutkan: hanya lewat grip.
  document.addEventListener('mousedown', (e) => {
    document.querySelectorAll('.fopt-row[draggable="true"]').forEach(r => r.setAttribute('draggable', 'false'));
    const g = e.target.closest && e.target.closest('.fopt-grip');
    if (g) g.closest('.fopt-row').setAttribute('draggable', 'true');
  });
  document.addEventListener('dragstart', (e) => {
    const r = e.target.closest && e.target.closest('.fopt-row');
    if (!r) return;
    FOPT.drag = Number(r.dataset.i);
    try { e.dataTransfer.setData('text/plain', 'opt'); e.dataTransfer.effectAllowed = 'move'; } catch (x) { }
  });
  document.addEventListener('dragover', (e) => {
    if (FOPT.drag < 0) return;
    if (e.target.closest && e.target.closest('.fopt-row')) e.preventDefault();
  });
  document.addEventListener('drop', (e) => {
    const r = e.target.closest && e.target.closest('.fopt-row');
    if (FOPT.drag < 0 || !r) return;
    e.preventDefault();
    const to = Number(r.dataset.i);
    const [m] = FOPT.rows.splice(FOPT.drag, 1);
    FOPT.rows.splice(to, 0, m);
    FOPT.drag = -1; FOPT.open = -1;
    foptRender();
  });
  document.addEventListener('dragend', () => { FOPT.drag = -1; });

  // ---------------------------------------------------------------- urut kolom
  const SORT = {};   // per tabel, hanya sesi ini (berlaku juga untuk Commenter/Read only)
  const NO_SORT_TYPES = ['attachment', 'button'];
  const NUM_TYPES = ['number', 'currency', 'percent', 'rating'];

  function sortLabels(type) {
    if (NUM_TYPES.includes(type)) return ['1 → 9', '9 → 1'];
    if (type === 'date' || type === 'created_time' || type === 'modified_time') return ['Oldest → Newest', 'Newest → Oldest'];
    if (type === 'checkbox') return ['Unchecked first', 'Checked first'];
    return ['A → Z', 'Z → A'];
  }
  function parseStamp(s) {
    const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
    return m ? new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)).getTime() : 0;
  }
  function sortValue(rec, f, table) {
    const v = rec[f.id];
    if (f.type === 'formula') { const r = evaluateFormula(f.formula, rec, table, f); return isNaN(Number(r)) ? String(r ?? '') : Number(r); }
    if (NUM_TYPES.includes(f.type)) return v === '' || v == null ? null : Number(v);
    if (f.type === 'checkbox') return v ? 1 : 0;
    if (f.type === 'created_time') return parseStamp(rec._createdAt);
    if (f.type === 'modified_time') return parseStamp(rec._modifiedAt || rec._createdAt);
    if (Array.isArray(v)) return v.map(x => (x && x.name) || x).join(', ');
    return v == null ? '' : String(v);
  }
  function applySort(table, records) {
    const s = SORT[table.id];
    const f = s && table.fields.find(x => x.id === s.fieldId);
    if (!f) return records;
    const dir = s.dir === 'desc' ? -1 : 1;
    return records.map((r, i) => [r, i, sortValue(r, f, table)]).sort((a, b) => {
      const x = a[2], y = b[2];
      const ex = x === null || x === '', ey = y === null || y === '';
      if (ex || ey) return ex && ey ? a[1] - b[1] : (ex ? 1 : -1);   // kosong selalu di bawah
      const c = (typeof x === 'number' && typeof y === 'number') ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' });
      return c ? c * dir : a[1] - b[1];
    }).map(a => a[0]);
  }
  function sortActive() { const t = getActiveTable(); return !!(t && SORT[t.id]); }

  // ---------------------------------------------------------------- menu kolom
  function closeColMenu() { document.getElementById('col-menu')?.remove(); }

  function openColMenu(fieldId, anchor) {
    closeColMenu();
    const table = getActiveTable();
    const f = table.fields.find(x => x.id === fieldId);
    if (!f) return;
    const base = getActiveBase();
    const role = getCurrentUserRole(getWorkspaceForBase(base));
    const canConfig = typeof canConfigureBase === 'function' ? canConfigureBase(role) : role === 'Creator';
    const cur = SORT[table.id] && SORT[table.id].fieldId === f.id ? SORT[table.id].dir : '';
    const [a, d] = sortLabels(f.type);
    const sortable = !NO_SORT_TYPES.includes(f.type);
    const item = (act, txt, on) => `<button type="button" data-colm="${act}" data-field-id="${f.id}" class="colm-item ${on ? 'on' : ''}">${txt}</button>`;
    const el = document.createElement('div');
    el.id = 'col-menu';
    el.className = 'col-menu';
    el.innerHTML = `
      <div class="colm-title" translate="no">${esc(f.name)}</div>
      ${canConfig ? `${item('edit', 'Edit column…')}<div class="colm-sep"></div>` : ''}
      ${sortable ? `${item('asc', 'Sort ' + a, cur === 'asc')}${item('desc', 'Sort ' + d, cur === 'desc')}${cur ? item('unsort', 'Clear sort') : ''}` : '<div class="colm-note">This column type cannot be sorted.</div>'}
      ${canConfig ? `<div class="colm-sep"></div><div class="colm-sub">Column color</div>
        <div class="fopt-pal colm-pal">
          <button type="button" data-colm="color" data-field-id="${f.id}" data-c="" class="fopt-sw none ${f.colColor ? '' : 'on'}" aria-label="No color">∅</button>
          ${OPT_PALETTE.map(c => `<button type="button" data-colm="color" data-field-id="${f.id}" data-c="${c}" class="fopt-sw ${f.colColor === c ? 'on' : ''}" style="background:${c}" aria-label="${c}"></button>`).join('')}
        </div>` : ''}`;
    document.body.appendChild(el);
    const r = anchor.getBoundingClientRect();
    const w = el.offsetWidth;
    el.style.top = Math.min(r.bottom + 4, window.innerHeight - el.offsetHeight - 8) + 'px';
    el.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px';
    if (typeof translateDom === "function") { try { translateDom(el); } catch (_) { } }
  }

  document.addEventListener('click', (e) => {
    const opener = e.target.closest && e.target.closest('[data-action="col-menu"]');
    if (opener) { e.stopPropagation(); openColMenu(opener.dataset.fieldId, opener); return; }
    const it = e.target.closest && e.target.closest('[data-colm]');
    if (it) {
      e.stopPropagation();
      const table = getActiveTable();
      const fid = it.dataset.fieldId;
      const k = it.dataset.colm;
      if (k === 'edit') {
        closeColMenu();
        const ef = table.fields.find(x => x.id === fid);
        if (ef) openFieldModal(ef);
        return;
      }
      if (k === 'asc' || k === 'desc') SORT[table.id] = { fieldId: fid, dir: k };
      else if (k === 'unsort') delete SORT[table.id];
      else if (k === 'color') {
        const f = table.fields.find(x => x.id === fid);
        if (f) { pushUndo(); if (it.dataset.c) f.colColor = it.dataset.c; else delete f.colColor; saveState(); syncBaseToGoogleDrive(getActiveBase().id, `Warna kolom ${f.name}`); }
      }
      closeColMenu();
      if (typeof viewPersist === 'function') viewPersist();
      renderBaseEditor();
      return;
    }
    if (!e.target.closest('#col-menu')) closeColMenu();
  }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeColMenu(); });

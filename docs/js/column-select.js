/* Pilih kolom dengan klik judul kolom (seperti Airtable): sorot satu kolom penuh, Shift = rentang, Ctrl/Cmd = tambah.
   Ctrl+C menyalin nilainya (bisa ditempel ke Excel/Sheets), Delete mengosongkan isinya, Esc membatalkan pilihan. */
'use strict';

  const COLSEL = { key: '', ids: [], anchor: null };
  const COLSEL_READONLY = ['formula', 'created_time', 'modified_time', 'button'];

  function colselTable() { try { return getActiveTable(); } catch (e) { return null; } }
  function colselCanEdit() {
    try { const b = getActiveBase(); return canEditRecords(getCurrentUserRole(getWorkspaceForBase(b))); } catch (e) { return false; }
  }
  function colselClear() { COLSEL.ids = []; COLSEL.anchor = null; colselApply(); }

  // Pasang sorotan ke tabel yang sedang tampil (dipanggil setiap selesai render).
  function colselApply() {
    const canvas = document.getElementById('base-data-canvas'), tbl = colselTable();
    if (!canvas || !tbl) return;
    const base = getActiveBase(), key = base && tbl ? base.id + ':' + tbl.id : '';
    if (key !== COLSEL.key) { COLSEL.key = key; COLSEL.ids = []; COLSEL.anchor = null; }
    const valid = new Set(tbl.fields.map(f => f.id));
    COLSEL.ids = COLSEL.ids.filter(id => valid.has(id));
    canvas.querySelectorAll('.col-sel,.col-sel-l,.col-sel-r,.col-sel-t,.col-sel-b').forEach(el => el.classList.remove('col-sel', 'col-sel-l', 'col-sel-r', 'col-sel-t', 'col-sel-b'));
    canvas.classList.toggle('has-colsel', COLSEL.ids.length > 0);
    if (!COLSEL.ids.length) return;
    const order = tbl.fields.map(f => f.id), on = new Set(COLSEL.ids);
    COLSEL.ids.forEach(id => {
      const i = order.indexOf(id), left = !on.has(order[i - 1]), right = !on.has(order[i + 1]);
      const cells = [...canvas.querySelectorAll(`th[data-field-id="${id}"], td[data-field-id="${id}"]`)];
      cells.forEach((c, n) => {
        c.classList.add('col-sel');
        if (left) c.classList.add('col-sel-l');
        if (right) c.classList.add('col-sel-r');
        if (n === 0) c.classList.add('col-sel-t');
        if (n === cells.length - 1) c.classList.add('col-sel-b');
      });
    });
  }

  // Sambungkan ke render tabel yang sudah ada.
  (function hook() {
    const orig = updateRowSelectionUI;
    updateRowSelectionUI = function () { orig.apply(this, arguments); colselApply(); };
  })();

  function colselText(rec, f, tbl) {
    if (f.type === 'formula') { try { const v = evaluateFormula(f.formula, rec, tbl, f); return v == null ? '' : String(v); } catch (e) { return ''; } }
    const v = rec[f.id];
    if (v == null) return '';
    if (f.type === 'checkbox') return v ? 'checked' : '';
    if (f.type === 'attachment') return (Array.isArray(v) ? v : []).map(x => x && x.name || '').join(', ');
    if (Array.isArray(v)) return v.join(', ');
    return String(v).replace(/\t/g, ' ');
  }

  function colselRows(tbl) {
    const ids = typeof visibleRowIds === 'function' ? visibleRowIds() : tbl.records.map(r => r.id);
    const map = new Map(tbl.records.map(r => [r.id, r]));
    return ids.map(id => map.get(id)).filter(Boolean);
  }

  function colselTsv() {
    const tbl = colselTable(); if (!tbl || !COLSEL.ids.length) return '';
    const order = tbl.fields.map(f => f.id);
    const fields = COLSEL.ids.slice().sort((a, b) => order.indexOf(a) - order.indexOf(b)).map(id => tbl.fields.find(f => f.id === id)).filter(Boolean);
    return colselRows(tbl).map(rec => fields.map(f => colselText(rec, f, tbl).replace(/[\r\n]+/g, ' ')).join('\t')).join('\n');
  }

  function colselClearValues() {
    const tbl = colselTable(); if (!tbl || !COLSEL.ids.length) return;
    if (!colselCanEdit()) return showToast('Role Anda hanya dapat melihat dan menyalin data');
    const fields = COLSEL.ids.map(id => tbl.fields.find(f => f.id === id)).filter(f => f && !COLSEL_READONLY.includes(f.type));
    if (!fields.length) return showToast('Kolom ini dihitung otomatis dan tidak dapat dikosongkan');
    const rows = colselRows(tbl);
    pushUndo();
    rows.forEach(rec => fields.forEach(f => {
      if (f.type === 'multiselect' || f.type === 'attachment') rec[f.id] = [];
      else if (f.type === 'checkbox') rec[f.id] = false;
      else if (f.type === 'rating' || f.type === 'number' || f.type === 'currency' || f.type === 'percent') delete rec[f.id];
      else rec[f.id] = '';
    }));
    saveState();
    try { syncBaseToGoogleDrive(getActiveBase().id, 'Kosongkan kolom'); } catch (e) { }
    renderBaseEditor();
    showToast(`${rows.length} baris x ${fields.length} kolom dikosongkan (Ctrl+Z untuk urungkan)`);
  }

  function colselTyping(el) {
    return !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !(el.type === 'checkbox' || el.type === 'radio') || el.isContentEditable);
  }
  function colselBlocked() {
    const m = document.getElementById('modal-backdrop');
    return (m && !m.classList.contains('hidden')) || !document.getElementById('base-data-canvas');
  }

  // Klik judul kolom: pilih. Shift = rentang, Ctrl/Cmd = tambah/hapus satu kolom.
  document.addEventListener('click', (e) => {
    const canvas = document.getElementById('base-data-canvas');
    if (!canvas || !canvas.contains(e.target)) return;
    const th = e.target.closest('th[data-field-id]');
    if (!th) {                                            // klik di tempat lain di tabel: batalkan pilihan kolom
      if (COLSEL.ids.length && !e.target.closest('#col-menu, #kb-palette')) colselClear();
      return;
    }
    if (e.target.closest('button, a, input, [data-action="resize-col"]')) return;
    if (document.getElementById('base-data-canvas')?.classList.contains('resizing')) return;
    const tbl = colselTable(); if (!tbl) return;
    const id = th.dataset.fieldId, order = tbl.fields.map(f => f.id);
    if (e.shiftKey && COLSEL.anchor && order.includes(COLSEL.anchor)) {
      const a = order.indexOf(COLSEL.anchor), b = order.indexOf(id), [lo, hi] = a < b ? [a, b] : [b, a];
      COLSEL.ids = order.slice(lo, hi + 1);
    } else if (e.ctrlKey || e.metaKey) {
      COLSEL.ids = COLSEL.ids.includes(id) ? COLSEL.ids.filter(x => x !== id) : COLSEL.ids.concat(id);
      COLSEL.anchor = id;
    } else if (COLSEL.ids.length === 1 && COLSEL.ids[0] === id) {
      COLSEL.ids = []; COLSEL.anchor = null;
    } else {
      COLSEL.ids = [id]; COLSEL.anchor = id;
    }
    window.getSelection && window.getSelection().removeAllRanges();
    colselApply();
  });

  document.addEventListener('copy', (e) => {
    if (!COLSEL.ids.length || colselBlocked() || colselTyping(document.activeElement)) return;
    const sel = window.getSelection && String(window.getSelection());
    if (sel) return;                                       // ada teks yang diblok manual: biarkan salin bawaan
    const tsv = colselTsv();
    e.clipboardData.setData('text/plain', tsv);
    e.preventDefault();
    const n = colselRows(colselTable()).length;
    showToast(`${COLSEL.ids.length} kolom x ${n} baris disalin`);
  });

  document.addEventListener('keydown', (e) => {
    if (!COLSEL.ids.length || colselBlocked() || colselTyping(document.activeElement)) return;
    if (e.key === 'Escape') { colselClear(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); colselClearValues(); }
  });

  (function colselCss() {
    const st = document.createElement('style');
    st.textContent = 'th[data-field-id]{cursor:pointer}' +
      '#base-data-canvas .col-sel{background-image:linear-gradient(rgba(22,110,225,.2),rgba(22,110,225,.2))}' +
      '#base-data-canvas th.col-sel{background-image:linear-gradient(rgba(22,110,225,.35),rgba(22,110,225,.35))}' +
      '#base-data-canvas .col-sel-l{box-shadow:inset 2px 0 0 #166ee1}#base-data-canvas .col-sel-r{box-shadow:inset -2px 0 0 #166ee1}' +
      '#base-data-canvas .col-sel-l.col-sel-r{box-shadow:inset 2px 0 0 #166ee1,inset -2px 0 0 #166ee1}' +
      '#base-data-canvas th.col-sel-t{border-top:2px solid #166ee1}' +
      '#base-data-canvas td.col-sel-b{border-bottom:2px solid #166ee1}';
    document.head.appendChild(st);
  })();

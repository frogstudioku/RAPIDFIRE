/* Toolbar tabel: Hide fields, Filter, Group, Sort, Color. Pengaturan tampilan disimpan per perangkat. */
'use strict';

  const VIEWS = {};            // tableId -> { hidden:[fieldId], filters:[{f,op,v}], group:'', color:'' }
  const VT = { open: '', anchor: null };
  const VIEWS_KEY = 'ft_views_v1';

  (function loadViews() {
    try {
      const raw = JSON.parse(localStorage.getItem(VIEWS_KEY) || '{}');
      Object.assign(VIEWS, raw.views || {});
      Object.assign(SORT, raw.sort || {});
    } catch (e) { /* abaikan */ }
  })();

  function viewPersist() {
    try { localStorage.setItem(VIEWS_KEY, JSON.stringify({ views: VIEWS, sort: SORT })); } catch (e) { /* abaikan */ }
  }
  function viewOf(table) {
    if (!VIEWS[table.id]) VIEWS[table.id] = { hidden: [], filters: [], group: '', color: '' };
    const v = VIEWS[table.id];
    // buang referensi ke kolom yang sudah dihapus
    const ids = new Set(table.fields.map(f => f.id));
    v.hidden = (v.hidden || []).filter(id => ids.has(id));
    v.filters = (v.filters || []).filter(c => ids.has(c.f));
    if (v.group && !ids.has(v.group)) v.group = '';
    if (v.color && !ids.has(v.color)) v.color = '';
    return v;
  }
  function visibleFields(table) {
    const v = viewOf(table);
    const vis = table.fields.filter(f => !v.hidden.includes(f.id));
    return vis.length ? vis : table.fields;
  }

  // ---------------------------------------------------------------- filter
  function fKind(f) {
    if (['number', 'currency', 'percent', 'rating', 'formula'].includes(f.type)) return 'num';
    if (f.type === 'select' || f.type === 'collaborator') return 'select';
    if (f.type === 'multiselect' || f.type === 'link') return 'multi';
    if (f.type === 'checkbox') return 'check';
    if (f.type === 'date') return 'date';
    return 'text';
  }
  const OPS = {
    text: [['contains', 'contains'], ['ncontains', 'does not contain'], ['is', 'is'], ['isnot', 'is not'], ['empty', 'is empty'], ['nempty', 'is not empty']],
    num: [['eq', '='], ['neq', '≠'], ['gt', '>'], ['lt', '<'], ['gte', '≥'], ['lte', '≤'], ['empty', 'is empty'], ['nempty', 'is not empty']],
    select: [['is', 'is'], ['isnot', 'is not'], ['empty', 'is empty'], ['nempty', 'is not empty']],
    multi: [['has', 'has'], ['nhas', 'does not have'], ['empty', 'is empty'], ['nempty', 'is not empty']],
    check: [['checked', 'is checked'], ['unchecked', 'is unchecked']],
    date: [['is', 'is'], ['before', 'is before'], ['after', 'is after'], ['empty', 'is empty'], ['nempty', 'is not empty']]
  };
  function needsValue(op) { return !['empty', 'nempty', 'checked', 'unchecked'].includes(op); }

  function matchCond(rec, table, c) {
    const f = table.fields.find(x => x.id === c.f);
    if (!f) return true;
    const kind = fKind(f);
    const raw = sortValue(rec, f, table);
    const s = String(raw == null ? '' : raw).toLowerCase();
    const v = String(c.v == null ? '' : c.v).toLowerCase();
    const empty = raw === null || raw === '' || raw === undefined || (kind === 'multi' && !s);
    switch (c.op) {
      case 'empty': return kind === 'check' ? !rec[f.id] : empty;
      case 'nempty': return !empty;
      case 'checked': return !!rec[f.id];
      case 'unchecked': return !rec[f.id];
      case 'contains': return s.includes(v);
      case 'ncontains': return !s.includes(v);
      case 'is': return kind === 'date' ? s.slice(0, 10) === v : s === v;
      case 'isnot': return s !== v;
      case 'has': return (Array.isArray(rec[f.id]) ? rec[f.id].map(x => String((x && x.name) || x).toLowerCase()) : s.split(', ')).includes(v);
      case 'nhas': return !(Array.isArray(rec[f.id]) ? rec[f.id].map(x => String((x && x.name) || x).toLowerCase()) : s.split(', ')).includes(v);
      case 'eq': return !empty && Number(raw) === Number(c.v);
      case 'neq': return empty || Number(raw) !== Number(c.v);
      case 'gt': return !empty && Number(raw) > Number(c.v);
      case 'lt': return !empty && Number(raw) < Number(c.v);
      case 'gte': return !empty && Number(raw) >= Number(c.v);
      case 'lte': return !empty && Number(raw) <= Number(c.v);
      case 'before': return !empty && s.slice(0, 10) < v;
      case 'after': return !empty && s.slice(0, 10) > v;
    }
    return true;
  }
  function viewFilterPass(table, rec) {
    const v = viewOf(table);
    return v.filters.every(c => !needsValue(c.op) || c.v !== '' && c.v != null ? matchCond(rec, table, c) : true);
  }

  // ---------------------------------------------------------------- warna baris & grup
  function viewRowStyle(table, rec) {
    const v = viewOf(table);
    if (!v.color) return '';
    const f = table.fields.find(x => x.id === v.color);
    if (!f) return '';
    const val = Array.isArray(rec[f.id]) ? rec[f.id][0] : rec[f.id];
    const i = (f.options || []).findIndex(o => o.label === val);
    if (i < 0) return '';
    return `style="background:${optHex(f.options[i], i)}2e"`;
  }
  function viewGroupKey(table, rec) {
    const v = viewOf(table);
    const f = table.fields.find(x => x.id === v.group);
    if (!f) return '';
    const val = rec[f.id];
    if (Array.isArray(val)) return val.map(x => (x && x.name) || x).join(', ') || 'Uncategorized';
    if (f.type === 'checkbox') return val ? 'Checked' : 'Unchecked';
    return val === undefined || val === null || val === '' ? 'Uncategorized' : String(val);
  }
  function viewGroupOrder(table, keys) {
    const v = viewOf(table);
    const f = table.fields.find(x => x.id === v.group);
    const opts = f && f.options ? f.options.map(o => o.label) : null;
    return [...keys].sort((a, b) => {
      if (a === 'Uncategorized') return 1;
      if (b === 'Uncategorized') return -1;
      if (opts) { const x = opts.indexOf(a), y = opts.indexOf(b); if (x !== y) return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }
      return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
    });
  }

  // ---------------------------------------------------------------- toolbar
  function vtRefreshButtons() {
    const table = typeof getActiveTable === 'function' ? getActiveTable() : null;
    if (!table) return;
    const v = viewOf(table);
    const sortOn = !!SORT[table.id];
    const st = { hide: v.hidden.length, filter: v.filters.length, group: v.group ? 1 : 0, sort: sortOn ? 1 : 0, color: v.color ? 1 : 0 };
    document.querySelectorAll('[data-vt]').forEach(b => {
      const n = st[b.dataset.vt] || 0;
      b.classList.toggle('vt-on', n > 0);
      const c = b.querySelector('.vt-count');
      if (c) { c.textContent = n && (b.dataset.vt === 'hide' || b.dataset.vt === 'filter') ? n : ''; c.classList.toggle('hidden', !(n && (b.dataset.vt === 'hide' || b.dataset.vt === 'filter'))); }
    });
  }

  function vtClose() { document.getElementById('vt-pop')?.remove(); VT.open = ''; }

  const fSel = (id, cls, items, cur, extra = '') =>
    `<select class="vt-ctl ${cls}" ${extra} data-k="${id}">${items.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;

  function vtBody(table) {
    const v = viewOf(table);
    if (VT.open === 'hide') {
      return `<div class="vt-title">Hide fields</div>
        ${table.fields.map(f => `<label class="vt-line"><input type="checkbox" class="vt-ctl" data-k="hide" data-f="${f.id}" ${v.hidden.includes(f.id) ? '' : 'checked'}><span translate="no">${esc(f.name)}</span></label>`).join('')}
        <div class="vt-actions"><button type="button" data-vtact="hide-all">Hide all</button><button type="button" data-vtact="show-all">Show all</button></div>`;
    }
    if (VT.open === 'filter') {
      const rows = v.filters.map((c, i) => {
        const f = table.fields.find(x => x.id === c.f);
        const kind = fKind(f);
        let val = '';
        if (needsValue(c.op)) {
          if (kind === 'select' || kind === 'multi') {
            const opts = f.type === 'collaborator' ? COLLABORATORS : (f.options || []).map(o => o.label);
            val = fSel('val', 'vt-val', [['', '—'], ...opts.map(o => [o, o])], c.v, `data-i="${i}"`);
          } else val = `<input class="vt-ctl vt-val" data-k="val" data-i="${i}" type="${kind === 'num' ? 'number' : kind === 'date' ? 'date' : 'text'}" value="${esc(c.v)}" placeholder="Value">`;
        }
        return `<div class="vt-cond">
          ${fSel('cf', 'vt-f', table.fields.map(x => [x.id, x.name]), c.f, `data-i="${i}" translate="no"`)}
          ${fSel('cop', 'vt-op', OPS[kind], c.op, `data-i="${i}"`)}
          ${val}
          <button type="button" class="vt-x" data-vtact="del-cond" data-i="${i}" aria-label="Remove condition">✕</button></div>`;
      }).join('');
      return `<div class="vt-title">Filter</div>
        ${rows || '<div class="vt-note">No filter conditions. Records are not filtered.</div>'}
        <div class="vt-actions"><button type="button" data-vtact="add-cond" class="vt-blue">+ Add condition</button>${v.filters.length ? '<button type="button" data-vtact="clear-cond">Clear all</button>' : ''}</div>
        ${v.filters.length > 1 ? '<div class="vt-note">All conditions must match (AND).</div>' : ''}`;
    }
    if (VT.open === 'group') {
      const gf = table.fields.filter(f => !['attachment', 'button', 'longtext'].includes(f.type));
      return `<div class="vt-title">Group by</div>
        ${fSel('group', 'vt-wide', [['', 'None'], ...gf.map(f => [f.id, f.name])], v.group, 'translate="no"')}`;
    }
    if (VT.open === 'sort') {
      const s = SORT[table.id];
      const sf = table.fields.filter(f => !NO_SORT_TYPES.includes(f.type));
      const cur = s ? table.fields.find(f => f.id === s.fieldId) : null;
      const [a, d] = sortLabels((cur || sf[0] || { type: 'text' }).type);
      return `<div class="vt-title">Sort by</div>
        ${fSel('sortf', 'vt-wide', [['', 'None'], ...sf.map(f => [f.id, f.name])], s ? s.fieldId : '', 'translate="no"')}
        ${s ? `<div class="vt-seg"><button type="button" data-vtact="dir-asc" class="${s.dir === 'asc' ? 'on' : ''}">${a}</button><button type="button" data-vtact="dir-desc" class="${s.dir === 'desc' ? 'on' : ''}">${d}</button></div>` : ''}`;
    }
    if (VT.open === 'color') {
      const cf = table.fields.filter(f => f.type === 'select' || f.type === 'multiselect');
      return `<div class="vt-title">Color records by</div>
        ${cf.length ? fSel('color', 'vt-wide', [['', 'None'], ...cf.map(f => [f.id, f.name])], v.color, 'translate="no"') : '<div class="vt-note">Add a Single select or Multiple select field to color records by it.</div>'}`;
    }
    return '';
  }

  function vtRender() {
    const table = getActiveTable();
    if (!table || !VT.open || !VT.anchor) return vtClose();
    let el = document.getElementById('vt-pop');
    if (!el) { el = document.createElement('div'); el.id = 'vt-pop'; el.className = 'vt-pop'; document.body.appendChild(el); }
    el.innerHTML = vtBody(table);
    const r = VT.anchor.getBoundingClientRect();
    el.style.top = Math.min(r.bottom + 4, window.innerHeight - 60) + 'px';
    el.style.left = Math.max(8, Math.min(r.left, window.innerWidth - el.offsetWidth - 8)) + 'px';
    if (typeof translateDom === 'function') { try { translateDom(el); } catch (e) { } }
  }

  function vtChanged() { viewPersist(); renderBaseEditor(); vtRender(); }

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-vt]');
    if (b) {
      e.stopPropagation();
      if (VT.open === b.dataset.vt) { vtClose(); return; }
      VT.open = b.dataset.vt; VT.anchor = b; vtRender(); return;
    }
    const act = e.target.closest && e.target.closest('[data-vtact]');
    if (act) {
      e.stopPropagation();
      const table = getActiveTable(), v = viewOf(table), k = act.dataset.vtact, i = Number(act.dataset.i);
      if (k === 'hide-all') v.hidden = table.fields.slice(1).map(f => f.id);
      else if (k === 'show-all') v.hidden = [];
      else if (k === 'add-cond') { const f = table.fields[0]; v.filters.push({ f: f.id, op: OPS[fKind(f)][0][0], v: '' }); }
      else if (k === 'del-cond') v.filters.splice(i, 1);
      else if (k === 'clear-cond') v.filters = [];
      else if (k === 'dir-asc' || k === 'dir-desc') { SORT[table.id].dir = k === 'dir-asc' ? 'asc' : 'desc'; }
      vtChanged();
      return;
    }
    if (VT.open && !e.target.closest('#vt-pop')) vtClose();
  }, true);

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.classList || !t.classList.contains('vt-ctl')) return;
    if (t.dataset.k === 'val' && t.tagName === 'INPUT') return;   // sudah diproses oleh handler input
    const table = getActiveTable(), v = viewOf(table), k = t.dataset.k, i = Number(t.dataset.i);
    if (k === 'hide') {
      const id = t.dataset.f;
      v.hidden = v.hidden.filter(x => x !== id);
      if (!t.checked) {
        if (table.fields.length - v.hidden.length <= 1) { t.checked = true; showToast('At least one field must stay visible'); return; }
        v.hidden.push(id);
      }
    } else if (k === 'cf') { const f = table.fields.find(x => x.id === t.value); v.filters[i] = { f: f.id, op: OPS[fKind(f)][0][0], v: '' }; }
    else if (k === 'cop') v.filters[i].op = t.value;
    else if (k === 'val') v.filters[i].v = t.value;
    else if (k === 'group') v.group = t.value;
    else if (k === 'color') v.color = t.value;
    else if (k === 'sortf') { if (t.value) SORT[table.id] = { fieldId: t.value, dir: (SORT[table.id] && SORT[table.id].dir) || 'asc' }; else delete SORT[table.id]; }
    vtChanged();
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.classList && t.classList.contains('vt-ctl') && t.dataset.k === 'val' && t.tagName === 'INPUT') {
      const table = getActiveTable(), v = viewOf(table);
      v.filters[Number(t.dataset.i)].v = t.value;
      viewPersist(); renderBaseEditor();    // jangan render ulang popover agar fokus tidak hilang
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') vtClose(); });

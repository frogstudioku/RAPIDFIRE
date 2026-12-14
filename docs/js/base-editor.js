/* Editor base, 21 tipe kolom, dan penegakan peran. */
'use strict';

  // =======================================================================
  // 10. BASE EDITOR, 21 FIELD TYPES, LONG TEXT POPUP & ROLE ENFORCEMENT
  // =======================================================================
  function openBase(baseId) {
    if (!firebaseAuth?.currentUser || !state.isAuthenticated) {
      openAuthModal('signin');
      return;
    }
    state.isAuthenticated = true;
    const base = state.bases.find(b => b.id === baseId) || state.bases[0];
    state.activeBaseId = base.id;
    const visibleTables = base.tables.filter(t => !t.hidden);
    state.activeTableId = (visibleTables[0] || base.tables[0]).id;
    state.activeViewType = 'grid';
    saveState();
    syncLandingAuthUI();
    switchScreen('screen-base');
    applyBaseTheme();
    renderBaseEditor();
  }

  function applyBaseTheme() {
    const dark = state.darkMode;
    const screen = document.getElementById('screen-base');
    const rail = document.getElementById('base-icon-rail');
    const topBar = document.getElementById('base-top-bar');
    const tabsBar = document.getElementById('base-table-tabs-bar');
    const toolbar = document.getElementById('base-view-toolbar');
    const footer = document.getElementById('base-footer-bar');
    const drawer = document.getElementById('omni-ai-drawer');

    if (dark) {
      screen.className = 'h-screen flex overflow-hidden select-none bg-[#181a1f] text-slate-100';
      rail.className = 'w-11 shrink-0 border-r border-white/10 bg-[#121418] text-slate-300 flex flex-col items-center justify-between py-3 z-30';
      topBar.className = 'h-12 border-b border-white/10 bg-[#1d2027] text-slate-100 px-3 sm:px-4 flex items-center justify-between gap-2 shrink-0';
      tabsBar.className = 'h-9 border-b border-white/10 bg-[#181a1f] text-slate-300 px-2 flex items-center justify-between gap-2 shrink-0 overflow-x-auto custom-scroll';
      toolbar.className = 'h-10 border-b border-white/10 bg-[#1d2027] text-slate-200 px-3 flex items-center justify-between gap-2 shrink-0 text-xs overflow-x-auto custom-scroll';
      footer.className = 'h-7 border-t border-white/10 bg-[#121418] text-slate-400 px-3 flex items-center justify-between text-[11px] shrink-0 gap-2';
      drawer.className = drawer.classList.contains('hidden')
        ? 'hidden w-80 border-l border-white/10 bg-[#1d2027] text-slate-100 p-4 flex flex-col justify-between shrink-0 overflow-y-auto custom-scroll'
        : 'w-80 border-l border-white/10 bg-[#1d2027] text-slate-100 p-4 flex flex-col justify-between shrink-0 overflow-y-auto custom-scroll';
    } else {
      screen.className = 'h-screen flex overflow-hidden select-none bg-slate-50 text-slate-900';
      rail.className = 'w-11 shrink-0 border-r border-slate-200 bg-white text-slate-600 flex flex-col items-center justify-between py-3 z-30';
      topBar.className = 'h-12 border-b border-slate-200 bg-white text-slate-900 px-3 sm:px-4 flex items-center justify-between gap-2 shrink-0';
      tabsBar.className = 'h-9 border-b border-slate-200 bg-slate-100 text-slate-700 px-2 flex items-center justify-between gap-2 shrink-0 overflow-x-auto custom-scroll';
      toolbar.className = 'h-10 border-b border-slate-200 bg-white text-slate-700 px-3 flex items-center justify-between gap-2 shrink-0 text-xs overflow-x-auto custom-scroll';
      footer.className = 'h-7 border-t border-slate-200 bg-white text-slate-500 px-3 flex items-center justify-between text-[11px] shrink-0 gap-2';
      drawer.className = drawer.classList.contains('hidden')
        ? 'hidden w-80 border-l border-slate-200 bg-white text-slate-900 p-4 flex flex-col justify-between shrink-0 overflow-y-auto custom-scroll'
        : 'w-80 border-l border-slate-200 bg-white text-slate-900 p-4 flex flex-col justify-between shrink-0 overflow-y-auto custom-scroll';
    }
  }

  function renderBaseEditor() {
    syncRoute();
    const base = getActiveBase();
    const table = getActiveTable();
    const ws = getWorkspaceForBase(base);
    const role = getCurrentUserRole(ws);
    const canEdit = canEditRecords(role);
    const canConfig = canConfigureBase(role);

    const badge = document.getElementById('base-color-badge');
    const titleLabel = document.getElementById('base-title-label');
    const rolePill = document.getElementById('base-role-pill');
    const gdriveLabel = document.getElementById('base-gdrive-label');
    const gdriveStatus = document.getElementById('base-gdrive-status');

    if (badge) {
      badge.style.backgroundColor = resolveBaseHex(base.color);
      badge.innerHTML = renderBaseIconGraphic(base, 'w-4 h-4');
    }
    if (titleLabel) titleLabel.textContent = base.name;
    if (rolePill) rolePill.textContent = role;

    const cfg = ensureBaseBackupConfig(base);
    if (gdriveLabel) {
      gdriveLabel.textContent = cfg.enabled && cfg.email ? `GDrive Sync (${cfg.email})` : 'Google Drive Backup';
    }
    if (gdriveStatus) {
      gdriveStatus.textContent = cfg.enabled && cfg.email
        ? `✓ Google Sheet aktif: ${cfg.email}${cfg.lastSyncedAt ? ' · ' + cfg.lastSyncedAt : ''}`
        : 'Google Drive Backup: Nonaktif';
    }

    const addTblBtn = document.getElementById('add-table-btn');
    const addFldBtn = document.getElementById('toolbar-add-field-btn');
    const addRecBtn = document.getElementById('toolbar-add-record-btn');
    if (addTblBtn) addTblBtn.disabled = !canConfig;
    if (addFldBtn) addFldBtn.disabled = !canConfig;
    if (addRecBtn) addRecBtn.disabled = !canEdit;

    const tabsList = document.getElementById('table-tabs-list');
    const displayedTables = showHiddenTables ? base.tables : base.tables.filter(t => !t.hidden);
    tabsList.innerHTML = displayedTables.map(t => {
      const active = t.id === table.id;
      const activeCls = state.darkMode
        ? (active ? 'bg-[#282c36] text-white border-t-2 border-t-[#166ee1]' : 'text-slate-400 hover:bg-white/5')
        : (active ? 'bg-white text-slate-950 border-t-2 border-t-[#166ee1]' : 'text-slate-600 hover:bg-white/60');
      return `
        <div class="h-full px-3 flex items-center gap-1.5 text-xs font-semibold rounded-t-lg shrink-0 ${activeCls} ${t.hidden ? 'opacity-50 italic' : ''}">
          <button type="button" data-action="select-table" data-table-id="${t.id}" class="cursor-pointer">${esc(t.name)}</button>
          <button type="button" data-action="open-table-menu" data-table-id="${t.id}" class="p-0.5 rounded hover:bg-black/10 cursor-pointer" title="Opsi Tabel">▾</button>
        </div>
      `;
    }).join('');

    document.querySelectorAll('.view-switch-btn').forEach(btn => {
      const active = btn.dataset.view === state.activeViewType;
      btn.className = active
        ? 'view-switch-btn px-2.5 py-1 rounded-md font-semibold bg-[#166ee1]/15 text-[#166ee1] cursor-pointer'
        : 'view-switch-btn px-2.5 py-1 rounded-md font-semibold opacity-75 hover:opacity-100 cursor-pointer';
    });

    const query = (document.getElementById('base-search-input')?.value || '').toLowerCase();
    const statusFilter = document.getElementById('base-status-filter')?.value || 'ALL';
    const groupBy = document.getElementById('base-group-select')?.value || 'NONE';

    const filteredRecords = table.records.filter(rec => {
      const st = String(rec.f_status || '').toLowerCase();
      if (statusFilter !== 'ALL' && st !== statusFilter.toLowerCase()) return false;
      if (!query) return true;
      return Object.values(rec).some(v => String(v ?? '').toLowerCase().includes(query));
    });

    const canvas = document.getElementById('base-data-canvas');
    const shownRecords = applySort(table, filteredRecords);
    if (state.activeViewType === 'kanban') renderKanbanView(canvas, table, filteredRecords, canEdit);
    else if (state.activeViewType === 'calendar') renderCalendarView(canvas, table, filteredRecords);
    else if (state.activeViewType === 'gallery') renderGalleryView(canvas, table, filteredRecords);
    else renderGridView(canvas, table, shownRecords, groupBy, canEdit, canConfig, role);

    const currencyFields = table.fields.filter(f => f.type === 'currency');
    const totalCurr = filteredRecords.reduce((sum, r) => {
      return sum + currencyFields.reduce((s, cf) => s + (Number(r[cf.id]) || 0), 0);
    }, 0);

    document.getElementById('base-record-summary').textContent = `${filteredRecords.length} of ${table.records.length} records · Role: ${role}`;
    document.getElementById('base-currency-summary').textContent = currencyFields.length ? `Total Anggaran: ${formatRupiah(totalCurr)}` : '';
  }

  function getStatusRowTint(rec) {
    if (!state.rowColorMode) return '';
    const st = String(rec.f_status || '').toLowerCase();
    if (st.includes('done') || st.includes('fa')) return state.darkMode ? 'bg-emerald-950/35' : 'bg-emerald-50/80';
    if (st.includes('progress')) return state.darkMode ? 'bg-amber-950/35' : 'bg-amber-50/80';
    if (st.includes('ticket')) return state.darkMode ? 'bg-blue-950/35' : 'bg-blue-50/80';
    return '';
  }

  function renderGridView(canvas, table, records, groupBy, canEdit, canConfig, role) {
    const borderCls = state.darkMode ? 'border-white/10' : 'border-slate-200';
    const headCls = state.darkMode ? 'bg-[#222630] text-slate-200' : 'bg-slate-100 text-slate-700';
    const rowHoverCls = state.darkMode ? 'hover:bg-white/[0.03]' : 'hover:bg-blue-50/40';
    const showCommentCol = canAddComment(role);

    const renderRowsHtml = (rowsArr) => rowsArr.map((rec, idx) => {
      const commentCount = (rec._comments || []).length;
      return `
        <tr data-rec-row="${esc(rec.id)}" class="border-b ${borderCls} ${rowHoverCls} ${getStatusRowTint(rec)} group">
          <td class="row-num-cell text-center text-[11px] border-r ${borderCls} font-mono">
            ${canEdit ? `<span class="row-grip" aria-hidden="true">⋮⋮</span>
            <input type="checkbox" class="row-check" data-action="row-select" data-rec-id="${rec.id}" title="Select row" aria-label="Select row">` : ''}
            <span class="row-num-text opacity-70">${idx + 1}</span>
          </td>
          ${table.fields.map(field => {
            const w = field.width || 160;
            const isLongText = field.type === 'longtext';
            return `
              <td style="width:${w}px; min-width:${w}px; max-width:${w}px;${field.colColor ? `background:${field.colColor}33` : ''}"
                  data-action="cell-click"
                  data-rec-id="${rec.id}"
                  data-field-id="${field.id}"
                  class="px-2.5 py-2 text-xs border-r ${borderCls} align-middle relative ${canEdit || isLongText ? 'cursor-pointer' : ''}">
                <div class="flex items-center justify-between gap-1 min-w-0">
                  <div class="truncate flex-1 min-w-0">${renderCellDisplay(rec, field, table)}</div>
                  ${isLongText ? `<button type="button" data-action="open-longtext-popup" data-rec-id="${rec.id}" data-field-id="${field.id}" title="Baca seluruh teks di pop-up" class="shrink-0 px-1 py-0.5 rounded bg-black/10 hover:bg-[#166ee1] hover:text-white text-[10px] cursor-pointer">⤢</button>` : ''}
                </div>
              </td>
            `;
          }).join('')}
          <td class="add-col-td"></td>
        </tr>
      `;
    }).join('');

    let bodyHtml = '';
    if (groupBy !== 'NONE') {
      const groups = {};
      records.forEach(r => {
        const key = r[groupBy] || 'Uncategorized';
        if (!groups[key]) groups[key] = [];
        groups[key].push(r);
      });
      bodyHtml = Object.entries(groups).map(([gName, gRows]) => `
        <tr class="${state.darkMode ? 'bg-white/[0.04]' : 'bg-slate-100/80'} border-b ${borderCls}">
          <td colspan="${table.fields.length + 2}" class="px-3 py-2 text-xs font-bold">
            <span>${esc(gName)}</span>
            <span class="ml-2 px-2 py-0.5 rounded-full bg-[#166ee1]/15 text-[#166ee1] text-[10px]">${gRows.length}</span>
          </td>
        </tr>
        ${renderRowsHtml(gRows)}
      `).join('');
    } else {
      bodyHtml = renderRowsHtml(records);
    }

    const addRowHtml = canEdit ? `
      <tr data-action="add-record" title="Tambah baris baru" class="border-b ${borderCls} ${rowHoverCls} cursor-pointer group/add">
        <td class="row-num-cell px-2 py-1.5 text-center border-r ${borderCls}">
          <button type="button" data-action="add-record" aria-label="Tambah baris baru" class="w-6 h-6 rounded inline-flex items-center justify-center text-[#166ee1] font-bold text-base hover:bg-[#166ee1]/15 cursor-pointer">+</button>
        </td>
        <td colspan="${table.fields.length + 2}" class="px-2.5 py-1.5 text-[11px] opacity-0 group-hover/add:opacity-60 transition">Tambah baris</td>
      </tr>` : '';

    canvas.innerHTML = `
      <div class="min-w-max">
        <table class="border-collapse text-left" style="width:max-content;min-width:100%">
          <thead class="sticky top-0 z-20 ${headCls} border-b ${borderCls} text-xs font-semibold">
            <tr>
              <th class="row-num-cell px-2 py-2.5 text-center border-r ${borderCls}">
                ${canEdit ? `<input type="checkbox" class="row-check row-check-all" data-action="row-select-all" title="Select all rows" aria-label="Select all rows">` : ''}<span class="row-hash">#</span>
              </th>
              ${table.fields.map(field => {
                const w = field.width || 160;
                const iconHint = field.showCalendarIcon ? '📅 ' : '';
                return `
                  <th style="width:${w}px; min-width:${w}px; max-width:${w}px;${field.colColor ? `background:${field.colColor};color:${textOn(field.colColor)}` : ''}"
                      data-field-id="${field.id}"
                      class="px-2.5 py-2.5 border-r ${borderCls} relative group select-none">
                    <div class="flex items-center justify-between gap-1.5 pr-2">
                      <button type="button" data-action="edit-field" data-field-id="${field.id}" title="Klik untuk mengedit kolom ${esc(field.name)}" class="flex-1 text-left truncate hover:text-[#166ee1] transition cursor-pointer">
                        ${iconHint}${esc(field.name)}
                      </button>
                      ${SORT[table.id] && SORT[table.id].fieldId === field.id ? `<span class="col-sort-ind" title="Sorted">${SORT[table.id].dir === 'desc' ? '↓' : '↑'}</span>` : ''}
                      <button type="button" data-action="col-menu" data-field-id="${field.id}" title="Sort & color" aria-label="Column menu" class="opacity-70 group-hover:opacity-100 px-1 py-0.5 rounded hover:bg-[#166ee1]/15 text-[10px] shrink-0 cursor-pointer">▾</button>
                      <button type="button" data-action="edit-field" data-field-id="${field.id}" title="Pengaturan & Tipe Kolom" class="opacity-70 group-hover:opacity-100 px-1 py-0.5 rounded hover:bg-[#166ee1]/15 hover:text-[#166ee1] text-[11px] shrink-0 cursor-pointer">✎</button>
                    </div>
                    <div data-action="resize-col" data-field-id="${field.id}" title="Geser untuk mengubah lebar kolom" class="absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-[#166ee1]"></div>
                  </th>
                `;
              }).join('')}
              <th class="add-col-th">
                ${canConfig ? `<button type="button" data-action="open-add-field" title="Tambah Kolom Baru" aria-label="Add column" class="add-col-btn">+</button>` : ''}
              </th>
            </tr>
          </thead>
          <tbody>
            ${bodyHtml || `<tr><td colspan="${table.fields.length + 2}" class="p-8 text-center text-xs opacity-60">Belum ada baris data yang cocok.</td></tr>`}
            ${addRowHtml}
          </tbody>
        </table>
      </div>
    `;
    updateRowSelectionUI();
  }

  function renderCellDisplay(rec, field, table) {
    const val = rec[field.id];
    if (field.type === 'formula') {
      const evaluated = evaluateFormula(field.formula, rec, table, field);
      if (evaluated === '' || evaluated === null || evaluated === undefined) return '';
      return `<span class="font-mono font-semibold text-emerald-500">${esc(evaluated)}</span>`;
    }
    if (field.type === 'currency') {
      if (val === undefined || val === null || val === '') return '';
      return `<span class="font-mono font-medium">${esc(formatRupiah(val))}</span>`;
    }
    if (field.type === 'number') {
      if (val === undefined || val === null || val === '') return '';
      return `<span class="font-mono">${esc(val)}</span>`;
    }
    if (field.type === 'percent') {
      if (val === undefined || val === null || val === '') return '';
      return `<span class="font-mono">${esc(val)}%</span>`;
    }
    if (field.type === 'checkbox') {
      return `<input type="checkbox" data-action="toggle-checkbox" data-rec-id="${rec.id}" data-field-id="${field.id}" ${val ? 'checked' : ''} class="w-4 h-4 accent-[#166ee1] cursor-pointer">`;
    }
    if (field.type === 'rating') {
      const ratingVal = Number(val) || 0;
      return `<div class="inline-flex items-center gap-0.5 text-amber-400">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-action="set-rating" data-rec-id="${rec.id}" data-field-id="${field.id}" data-val="${n}" class="cursor-pointer text-xs">${n <= ratingVal ? '★' : '☆'}</button>`).join('')}</div>`;
    }
    if (field.type === 'select') {
      if (!val) return '';
      return pillHtml(field, val);
    }
    if (field.type === 'multiselect') {
      const arr = Array.isArray(val) ? val : [];
      if (!arr.length) return '';
      return `<div class="flex flex-wrap gap-1">${arr.map(item => pillHtml(field, item, true)).join('')}</div>`;
    }
    if (field.type === 'collaborator') {
      if (!val) return '';
      const init = String(val).split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
      return `<span class="inline-flex items-center gap-1.5"><span class="w-5 h-5 rounded-full bg-[#166ee1] text-white text-[10px] font-bold inline-flex items-center justify-center">${esc(init)}</span><span>${esc(val)}</span></span>`;
    }
    if (field.type === 'attachment') {
      const files = Array.isArray(val) ? val : [];
      if (!files.length) return `<span class="opacity-45 text-[11px]">+ Upload file</span>`;
      return `<div class="flex items-center gap-1.5 overflow-hidden">${files.map(f => `<span class="px-2 py-0.5 rounded bg-[#166ee1]/15 text-[#166ee1] text-[10px] font-semibold truncate">${esc(f.name)}</span>`).join('')}</div>`;
    }
    if (field.type === 'link') {
      const linked = Array.isArray(val) ? val : [];
      if (!linked.length) return `<span class="opacity-45 text-[11px]">+ Link record</span>`;
      return `<div class="flex flex-wrap gap-1">${linked.map(item => `<span class="px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-400 text-[10px] font-semibold">${esc(item.name || item)}</span>`).join('')}</div>`;
    }
    if (field.type === 'phone') {
      if (!val) return '';
      return `<span class="inline-flex items-center gap-1 text-emerald-500 font-medium"><span>📱</span><span>${esc(val)}</span></span>`;
    }
    if (field.type === 'email') {
      if (!val) return '';
      return `<span class="text-[#166ee1] underline decoration-dotted">${esc(val)}</span>`;
    }
    if (field.type === 'url') {
      if (!val) return '';
      return `<span class="text-[#166ee1] underline truncate">${esc(val)}</span>`;
    }
    if (field.type === 'barcode') {
      if (!val) return `<span class="opacity-45 text-[11px]">Scan barcode</span>`;
      return `<span class="font-mono text-[11px] px-1.5 py-0.5 rounded bg-black/10">▮▮ ${esc(val)}</span>`;
    }
    if (field.type === 'button') {
      return `<button type="button" data-action="run-row-button" data-rec-id="${rec.id}" data-field-id="${field.id}" class="px-2.5 py-1 rounded-md bg-[#166ee1] hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer">${esc(field.buttonLabel || 'Aksi')}</button>`;
    }
    if (field.type === 'created_time') {
      return `<span class="opacity-70 text-[11px]">${esc(rec._createdAt || '01/12/2026 09:00')}</span>`;
    }
    if (field.type === 'modified_time') {
      return `<span class="opacity-70 text-[11px]">${esc(rec._modifiedAt || rec._createdAt || 'Baru saja')}</span>`;
    }
    if (field.type === 'longtext') {
      if (!val) return `<span class="opacity-40 italic">Klik untuk tulis / baca...</span>`;
      const firstLine = String(val).split('\n')[0];
      return `<span class="whitespace-pre-wrap line-clamp-1">${esc(firstLine)}</span>`;
    }
    return esc(val ?? '');
  }

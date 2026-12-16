/* Pembaca dan editor teks panjang. */
'use strict';

  // =======================================================================
  // 11. LONG TEXT POP-UP READER & EDITOR (LIKE ATTACHED SCREENSHOT)
  // =======================================================================
  function openLongTextPopup(recId, fieldId) {
    const table = getActiveTable();
    const rec = table.records.find(r => r.id === recId);
    const field = table.fields.find(f => f.id === fieldId);
    if (!rec || !field) return;

    const ws = getWorkspaceForBase(getActiveBase());
    const role = getCurrentUserRole(ws);
    const canEdit = canEditRecords(role);
    const currentText = String(rec[field.id] ?? '');

    openModal(`
      <div class="space-y-3">
        <div class="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded bg-slate-900 text-white text-[11px] font-mono">≡</span>
            <div>
              <h3 class="text-sm font-bold text-slate-950">${esc(field.name)}</h3>
              <p class="text-[11px] text-slate-500">Baris: ${esc(rec.f_title || rec.f_campaign || rec.id)} · Role: <strong>${esc(role)}</strong></p>
            </div>
          </div>
          <button type="button" data-action="close-modal" class="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
        </div>

        <div class="rounded-2xl bg-[#252932] text-slate-100 p-4 border border-slate-700 shadow-inner">
          <textarea id="longtext-popup-textarea" rows="12" ${canEdit ? '' : 'readonly'} class="w-full bg-transparent text-slate-100 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap focus:outline-none custom-scroll resize-y" placeholder="Tulis atau baca detail ${esc(field.name)} secara lengkap...">${esc(currentText)}</textarea>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
          <div class="flex items-center gap-2">
            <button type="button" data-action="copy-longtext-popup" class="px-3 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
              📋 Salin Teks
            </button>
            ${!canEdit ? `<span class="text-[11px] text-amber-700 font-medium">Mode baca saja (${esc(role)})</span>` : ''}
          </div>
          <div class="flex gap-2">
            <button type="button" data-action="close-modal" class="px-4 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer">Tutup</button>
            ${canEdit ? `
              <button type="button" data-action="save-longtext-popup" data-rec-id="${rec.id}" data-field-id="${field.id}" class="px-4 py-1.5 rounded-xl bg-[#166ee1] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer">
                Simpan Teks
              </button>
            ` : ''}
          </div>
        </div>
      </div>
    `);
  }

  function openRowCommentsModal(recId) {
    const table = getActiveTable();
    const rec = table.records.find(r => r.id === recId);
    if (!rec) return;
    const comments = rec._comments || [];
    const ws = getWorkspaceForBase(getActiveBase());
    const role = getCurrentUserRole(ws);
    const allowed = canAddComment(role);

    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h3 class="text-sm font-bold text-slate-950">Komentar Baris</h3>
            <p class="text-[11px] text-slate-500">${esc(rec.f_title || rec.f_campaign || rec.id)} · Role Anda: <strong>${esc(role)}</strong></p>
          </div>
          <button type="button" data-action="close-modal" class="text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
        </div>

        <div class="space-y-2 max-h-56 overflow-y-auto">
          ${comments.map(c => `
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div class="flex items-center justify-between font-bold text-slate-800 mb-1">
                <span>${esc(c.author)}</span>
                <span class="text-[10px] font-normal text-slate-400">${esc(c.time)}</span>
              </div>
              <p class="text-slate-700 whitespace-pre-line">${esc(c.text)}</p>
            </div>
          `).join('') || '<div class="text-xs text-slate-400 py-4 text-center">Belum ada komentar pada baris ini.</div>'}
        </div>

        ${allowed ? `
          <div class="flex gap-2 pt-2 border-t border-slate-100">
            <input id="new-row-comment-input" type="text" placeholder="Tulis komentar untuk baris ini..." class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs">
            <button type="button" data-action="submit-row-comment" data-rec-id="${rec.id}" class="px-4 py-2 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Kirim</button>
          </div>
        ` : '<div class="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-xl">Role Read only hanya dapat melihat data dan komentar.</div>'}
      </div>
    `);
  }

  function startInlineCellEdit(td, rec, field, table) {
    if (field.type === 'formula' || field.type === 'created_time' || field.type === 'modified_time' || field.type === 'button') return;
    if (field.type === 'checkbox' || field.type === 'rating') return;

    if (field.type === 'longtext') {
      openLongTextPopup(rec.id, field.id);
      return;
    }

    if (field.type === 'attachment') {
      openAttachmentModal(rec, field);
      return;
    }
    if (field.type === 'link') {
      openLinkRecordModal(rec, field);
      return;
    }
    if (field.type === 'barcode') {
      openBarcodeModal(rec, field);
      return;
    }

    const curVal = rec[field.id];
    const baseId = getActiveBase().id;

    if (field.type === 'select') {
      const opts = field.options || [];
      td.innerHTML = `
        <select class="w-full px-1.5 py-1 rounded bg-white text-slate-900 text-xs border border-[#166ee1]">
          <option value="">— Kosong —</option>
          ${opts.map(o => `<option value="${esc(o.label)}" ${curVal === o.label ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
        </select>
      `;
      const sel = td.querySelector('select');
      sel.focus();
      let commitSelDone = false;
      const commitSel = () => {
        if (commitSelDone) return; commitSelDone = true;
        pushUndo();
        rec[field.id] = sel.value;
        rec._modifiedAt = nowTimestamp();
        saveState();
        syncBaseToGoogleDrive(baseId, `Ubah kolom ${field.name}`);
        renderBaseEditor();
      };
      sel.addEventListener('change', commitSel);
      sel.addEventListener('blur', commitSel);
      return;
    }

    if (field.type === 'collaborator') {
      td.innerHTML = `
        <select class="w-full px-1.5 py-1 rounded bg-white text-slate-900 text-xs border border-[#166ee1]">
          <option value="">— Pilih PIC —</option>
          ${COLLABORATORS.map(c => `<option value="${esc(c)}" ${curVal === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
        </select>
      `;
      const sel = td.querySelector('select');
      sel.focus();
      let commitCollabDone = false;
      const commitCollab = () => {
        if (commitCollabDone) return; commitCollabDone = true;
        pushUndo();
        rec[field.id] = sel.value;
        rec._modifiedAt = nowTimestamp();
        saveState();
        syncBaseToGoogleDrive(baseId, `Ubah PIC pada ${field.name}`);
        renderBaseEditor();
      };
      sel.addEventListener('change', commitCollab);
      sel.addEventListener('blur', commitCollab);
      return;
    }

    if (field.type === 'multiselect') {
      const selectedSet = new Set(Array.isArray(curVal) ? curVal : []);
      const choices = (field.options && field.options.length)
        ? field.options.map(o => o.label)
        : ['Urgent', 'Campaign', 'Review', 'VIP', 'Q4'];
      openModal(`
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold">Pilih ${esc(field.name)}</h3>
            <button type="button" data-action="close-modal" class="text-slate-400 cursor-pointer">✕</button>
          </div>
          <div id="ms-checkbox-list" class="space-y-1.5">
            ${choices.map(ch => `
              <label class="flex items-center gap-2 p-2 rounded-lg border border-slate-200 text-xs cursor-pointer">
                <input type="checkbox" value="${esc(ch)}" ${selectedSet.has(ch) ? 'checked' : ''} class="ms-choice accent-[#166ee1]">
                <span>${esc(ch)}</span>
              </label>
            `).join('')}
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" data-action="close-modal" class="px-3 py-1.5 rounded-xl border text-xs cursor-pointer">Batal</button>
            <button type="button" id="save-ms-btn" class="px-4 py-1.5 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Simpan</button>
          </div>
        </div>
      `);
      document.getElementById('save-ms-btn').addEventListener('click', () => {
        pushUndo();
        const picked = [...document.querySelectorAll('.ms-choice:checked')].map(i => i.value);
        rec[field.id] = picked;
        rec._modifiedAt = nowTimestamp();
        saveState();
        syncBaseToGoogleDrive(baseId, `Update ${field.name}`);
        closeModal();
        renderBaseEditor();
      });
      return;
    }

    const inputType = field.type === 'date'
      ? 'date'
      : (['number', 'currency', 'percent'].includes(field.type) ? 'number' : 'text');
    const stepAttr = ['number', 'currency', 'percent'].includes(field.type) ? 'step="any"' : '';
    const normalizedDateVal = (field.type === 'date' && curVal)
      ? (() => {
          const dt = parseFlexibleDate(curVal);
          if (!dt) return String(curVal);
          const y = dt.getFullYear();
          const m = String(dt.getMonth() + 1).padStart(2, '0');
          const d = String(dt.getDate()).padStart(2, '0');
          return `${y}-${m}-${d}`;
        })()
      : (curVal ?? '');

    if (field.type === 'date') {
      openDateCalendarPopup(td, rec, field, normalizedDateVal, baseId);
      return;
    }

    td.innerHTML = `<input type="${inputType}" ${stepAttr} value="${esc(normalizedDateVal)}" class="w-full px-1.5 py-1 rounded bg-white text-slate-900 text-xs border border-[#166ee1] focus:outline-none">`;
    const inp = td.querySelector('input');
    inp.focus();
    if (inputType === 'text') inp.select();

    let committed = false;
    const commit = () => {
      if (committed) return;
      committed = true;
      pushUndo();
      let nextVal = inp.value;
      if (['number', 'currency', 'percent'].includes(field.type)) {
        nextVal = nextVal === '' ? '' : Number(nextVal);
      }
      rec[field.id] = nextVal;
      rec._modifiedAt = nowTimestamp();
      saveState();
      syncBaseToGoogleDrive(baseId, `Ubah ${field.name}`);
      renderBaseEditor();
    };

    inp.addEventListener('change', () => {
      if (field.type === 'date') commit();
    });
    inp.addEventListener('blur', commit);
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') commit();
      if (e.key === 'Escape') { committed = true; renderBaseEditor(); }
    });
  }

  function openDateCalendarPopup(td, rec, field, initialIsoDate, baseId) {
    document.querySelectorAll('.date-calendar-popover').forEach(el => el.remove());

    const parsedInit = parseFlexibleDate(initialIsoDate);
    const today = new Date();
    let viewYear = parsedInit ? parsedInit.getFullYear() : today.getFullYear();
    let viewMonth = parsedInit ? parsedInit.getMonth() : today.getMonth();
    let selectedIso = parsedInit
      ? `${parsedInit.getFullYear()}-${String(parsedInit.getMonth() + 1).padStart(2, '0')}-${String(parsedInit.getDate()).padStart(2, '0')}`
      : '';

    const monthNames = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const dayHeaders = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

    const popover = document.createElement('div');
    popover.className = 'date-calendar-popover fixed z-[125] w-72 rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl p-3.5 select-none';

    const positionPopover = () => {
      const rect = td.getBoundingClientRect();
      const popWidth = 288;
      const popHeight = 330;
      let left = rect.left;
      let top = rect.bottom + 6;
      if (left + popWidth > window.innerWidth - 12) {
        left = Math.max(12, window.innerWidth - popWidth - 12);
      }
      if (top + popHeight > window.innerHeight - 12) {
        top = Math.max(12, rect.top - popHeight - 6);
      }
      popover.style.left = `${left}px`;
      popover.style.top = `${top}px`;
    };

    const applyDateSelection = (isoStr) => {
      pushUndo();
      rec[field.id] = isoStr;
      rec._modifiedAt = nowTimestamp();
      saveState();
      syncBaseToGoogleDrive(baseId, `Ubah tanggal ${field.name}`);
      cleanup();
      renderBaseEditor();
      showToast(isoStr ? `${field.name}: ${isoStr}` : `${field.name} dikosongkan`);
    };

    const cleanup = () => {
      popover.remove();
      document.removeEventListener('mousedown', handleOutsideClick, true);
      window.removeEventListener('resize', positionPopover);
    };

    const handleOutsideClick = (ev) => {
      if (!popover.contains(ev.target) && !td.contains(ev.target)) {
        cleanup();
      }
    };

    const renderCalendarGrid = () => {
      const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

      const cells = [];
      for (let i = firstDayOfMonth - 1; i >= 0; i--) {
        cells.push({ day: prevMonthDays - i, muted: true, iso: '' });
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        cells.push({ day: d, muted: false, iso });
      }
      while (cells.length % 7 !== 0) {
        cells.push({ day: cells.length - (firstDayOfMonth + daysInMonth) + 1, muted: true, iso: '' });
      }

      const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

      popover.innerHTML = `
        <div class="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-100">
          <div>
            <div class="text-[10px] font-bold uppercase tracking-wider text-[#166ee1]">${esc(field.name)}</div>
            <div class="text-xs font-extrabold text-slate-900">${monthNames[viewMonth]} ${viewYear}</div>
          </div>
          <div class="flex items-center gap-1">
            <button type="button" data-cal-nav="prev-month" class="w-7 h-7 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-bold flex items-center justify-center cursor-pointer" title="Bulan sebelumnya">‹</button>
            <button type="button" data-cal-nav="today" class="px-2 h-7 rounded-lg border border-slate-200 hover:bg-blue-50 hover:text-[#166ee1] text-[10px] font-bold cursor-pointer">Hari Ini</button>
            <button type="button" data-cal-nav="next-month" class="w-7 h-7 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-bold flex items-center justify-center cursor-pointer" title="Bulan berikutnya">›</button>
          </div>
        </div>

        <div class="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 mb-1.5">
          ${dayHeaders.map(dh => `<div>${dh}</div>`).join('')}
        </div>

        <div class="grid grid-cols-7 gap-1 text-center text-xs">
          ${cells.map(c => {
            if (c.muted) {
              return `<div class="h-7 rounded-lg flex items-center justify-center text-slate-300 text-[11px]">${c.day}</div>`;
            }
            const isSelected = c.iso === selectedIso;
            const isToday = c.iso === todayIso;
            const btnCls = isSelected
              ? 'bg-[#166ee1] text-white font-bold shadow-xs'
              : (isToday
                ? 'bg-blue-50 text-[#166ee1] font-bold ring-1 ring-[#166ee1]/40 hover:bg-blue-100'
                : 'text-slate-700 hover:bg-slate-100 font-medium');
            return `<button type="button" data-cal-date="${c.iso}" class="h-7 rounded-lg flex items-center justify-center text-[11px] transition cursor-pointer ${btnCls}">${c.day}</button>`;
          }).join('')}
        </div>

        <div class="flex items-center justify-between pt-2.5 mt-2.5 border-t border-slate-100 text-[11px]">
          <button type="button" data-cal-nav="clear" class="px-2.5 py-1 rounded-lg text-rose-600 hover:bg-rose-50 font-semibold cursor-pointer">Hapus Tanggal</button>
          <button type="button" data-cal-nav="close" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer">Tutup</button>
        </div>
      `;

      popover.querySelectorAll('[data-cal-date]').forEach(btn => {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          selectedIso = btn.dataset.calDate;
          applyDateSelection(selectedIso);
        });
      });

      popover.querySelector('[data-cal-nav="prev-month"]')?.addEventListener('click', (ev) => {
        ev.stopPropagation();
        viewMonth--;
        if (viewMonth < 0) { viewMonth = 11; viewYear--; }
        renderCalendarGrid();
      });

      popover.querySelector('[data-cal-nav="next-month"]')?.addEventListener('click', (ev) => {
        ev.stopPropagation();
        viewMonth++;
        if (viewMonth > 11) { viewMonth = 0; viewYear++; }
        renderCalendarGrid();
      });

      popover.querySelector('[data-cal-nav="today"]')?.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const tIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        applyDateSelection(tIso);
      });

      popover.querySelector('[data-cal-nav="clear"]')?.addEventListener('click', (ev) => {
        ev.stopPropagation();
        applyDateSelection('');
      });

      popover.querySelector('[data-cal-nav="close"]')?.addEventListener('click', (ev) => {
        ev.stopPropagation();
        cleanup();
      });
    };

    renderCalendarGrid();
    document.body.appendChild(popover);
    positionPopover();

    setTimeout(() => {
      document.addEventListener('mousedown', handleOutsideClick, true);
      window.addEventListener('resize', positionPopover);
    }, 0);
  }

  // ---- warna kolom kanban: Creator/Editor dibagikan ke tim, lainnya tersimpan lokal.
  const KB_PALETTE = ['#dc2626', '#ea580c', '#f59e0b', '#eab308', '#84cc16', '#16a34a', '#059669', '#0d9488', '#0891b2', '#0ea5e9',
    '#2563eb', '#4f46e5', '#7c3aed', '#9333ea', '#c026d3', '#db2777', '#e11d48', '#92400e', '#475569', '#0f172a'];
  function kbCanShare() { try { const b = getActiveBase(); return canEditRecords(getCurrentUserRole(getWorkspaceForBase(b))); } catch (e) { return false; } }
  function kbGetColors(table) {
    let loc = {};
    try { loc = JSON.parse(localStorage.getItem('ft_kb_' + table.id) || '{}') || {}; } catch (e) {}
    return Object.assign({}, table.kanbanColors || {}, kbCanShare() ? {} : loc);
  }
  function kbSetColor(col, hex) {
    const table = getActiveTable(); if (!table) return;
    if (kbCanShare()) {
      pushUndo();
      table.kanbanColors = Object.assign({}, table.kanbanColors || {});
      if (hex) table.kanbanColors[col] = hex; else delete table.kanbanColors[col];
      saveState();
    } else {
      let loc = {};
      try { loc = JSON.parse(localStorage.getItem('ft_kb_' + table.id) || '{}') || {}; } catch (e) {}
      if (hex) loc[col] = hex; else delete loc[col];
      try { localStorage.setItem('ft_kb_' + table.id, JSON.stringify(loc)); } catch (e) {}
    }
    renderBaseEditor();
  }
  function kbClosePalette() { const o = document.getElementById('kb-palette'); if (o) o.remove(); }
  function kbPlacePalette() {
    const pop = document.getElementById('kb-palette'); if (!pop) return;
    if (!pop._btn || !pop._btn.isConnected) return kbClosePalette();
    const r = pop._btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    if (r.bottom < 0 || r.top > innerHeight) return kbClosePalette();
    pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
    pop.style.top = (r.bottom + 6 + h > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-kb="color"]');
    if (!b) { if (!e.target.closest || !e.target.closest('#kb-palette')) kbClosePalette(); return; }
    e.preventDefault();
    const had = document.getElementById('kb-palette'); kbClosePalette();
    if (had && had.dataset.col === b.dataset.col) return;
    const col = b.dataset.col;
    const pop = document.createElement('div');
    pop.id = 'kb-palette'; pop.dataset.col = col; pop.setAttribute('role', 'dialog');
    pop.innerHTML = `<div class="anp-title">Warna kolom</div><div class="anp-grid">${KB_PALETTE.map(h => `<button type="button" class="anp-sw" data-hex="${h}" style="background:${h}" title="${h}" aria-label="${h}"></button>`).join('')}</div><button type="button" class="anp-none" data-hex="">Tanpa warna</button>`;
    document.body.appendChild(pop);
    pop._btn = b; kbPlacePalette();
    pop.addEventListener('click', (ev) => {
      const sw = ev.target.closest('[data-hex]'); if (!sw) return;
      kbClosePalette(); kbSetColor(col, sw.dataset.hex);
    });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') kbClosePalette(); });
  window.addEventListener('scroll', kbPlacePalette, { passive: true, capture: true });
  window.addEventListener('resize', kbPlacePalette);
  (function kbCss() {
    const st = document.createElement('style');
    st.textContent = '#kb-palette{position:fixed;z-index:100002;width:224px;background:#fff;color:#334155;border:1px solid #e2e8f0;border-radius:14px;box-shadow:0 14px 40px rgba(15,23,42,.22);padding:12px}' +
      '#kb-palette .anp-title{font-size:12px;font-weight:700;margin-bottom:8px}' +
      '#kb-palette .anp-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}' +
      '#kb-palette .anp-sw{width:32px;height:32px;border-radius:9px;border:2px solid #fff;box-shadow:0 0 0 1px #cbd5e1;cursor:pointer;transition:transform .12s}' +
      '#kb-palette .anp-sw:hover{transform:scale(1.15)}' +
      '#kb-palette .anp-none{margin-top:10px;width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:9px;background:#f8fafc;font-size:12px;font-weight:600;color:#475569;cursor:pointer}' +
      '.kb-clr{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:8px;cursor:pointer}.kb-clr:hover{background:rgba(100,116,139,.18)}' +
      '.kb-clr-dot{display:block;width:14px;height:14px;border-radius:50%;box-shadow:0 0 0 1.5px #fff,0 0 0 2.5px #cbd5e1;background:conic-gradient(#dc2626,#f59e0b,#16a34a,#0ea5e9,#7c3aed,#dc2626)}';
    document.head.appendChild(st);
  })();

  function renderKanbanView(canvas, table, records, canEdit) {
    const statusField = table.fields.find(f => f.type === 'select');
    const cols = statusField && statusField.options ? statusField.options.map(o => o.label) : ['To do', 'In progress', 'Done'];
    const titleField = table.fields.find(f => f.type === 'text') || table.fields[0];

    const kbColors = kbGetColors(table);
    canvas.innerHTML = `
      <div class="p-4 flex gap-4 overflow-x-auto min-h-full items-start">
        ${cols.map(colName => {
          const cards = records.filter(r => (r[statusField?.id] || cols[0]) === colName);
          const hx = kbColors[colName];
          const tint = hx ? `style="background:${hx}1f;border-color:${hx};border-top:5px solid ${hx}"` : '';
          return `
            <div class="w-72 shrink-0 rounded-2xl border ${state.darkMode ? 'border-white/10 bg-[#222630]' : 'border-slate-200 bg-slate-100/80'} p-3 space-y-2.5" ${tint}>
              <div class="flex items-center justify-between text-xs font-bold px-1 gap-2">
                <span class="flex-1 truncate">${esc(colName)}</span>
                <span class="px-2 py-0.5 rounded-full bg-[#166ee1]/15 text-[#166ee1] text-[10px]">${cards.length}</span>
                <button type="button" data-kb="color" data-col="${esc(colName)}" title="Warna kolom" aria-label="Warna kolom" class="kb-clr"><span class="kb-clr-dot" style="${hx ? 'background:' + hx : ''}"></span></button>
              </div>
              <div class="space-y-2">
                ${cards.map(c => `
                  <div class="p-3 rounded-xl border ${state.darkMode ? 'border-white/10 bg-[#181a1f]' : 'border-slate-200 bg-white'} shadow-2xs space-y-2">
                    <div class="text-xs font-bold">${esc(c[titleField.id] || 'Untitled')}</div>
                    <div class="flex items-center justify-between text-[11px] opacity-75">
                      <span>${esc(c.f_pic || c.f_marcom || '')}</span>
                      ${c.f_budget ? `<span class="font-mono">${esc(formatRupiah(c.f_budget))}</span>` : ''}
                    </div>
                    ${canEdit && statusField ? `
                      <select data-action="kanban-move" data-rec-id="${c.id}" data-field-id="${statusField.id}" class="w-full px-2 py-1 rounded border border-current/15 bg-transparent text-[11px]">
                        ${cols.map(op => `<option value="${esc(op)}" ${op === colName ? 'selected' : ''}>Move to: ${esc(op)}</option>`).join('')}
                      </select>
                    ` : ''}
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderCalendarView(canvas, table, records) {
    const dateField = table.fields.find(f => f.type === 'date');
    const titleField = table.fields.find(f => f.type === 'text') || table.fields[0];
    const days = Array.from({ length: 31 }, (_, i) => i + 1);

    canvas.innerHTML = `
      <div class="p-4">
        <div class="text-xs font-bold mb-3 opacity-80">Kalender Jadwal (${esc(table.name)})</div>
        <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          ${days.map(day => {
            const dayStr = String(day).padStart(2, '0');
            const matching = records.filter(r => {
              const dt = parseFlexibleDate(r[dateField?.id]);
              return dt && dt.getDate() === day;
            });
            return `
              <div class="min-h-24 p-2 rounded-xl border ${state.darkMode ? 'border-white/10 bg-[#222630]' : 'border-slate-200 bg-white'} text-xs">
                <div class="font-mono text-[11px] font-bold opacity-60 mb-1">${dayStr}</div>
                <div class="space-y-1">
                  ${matching.map(m => `<div class="px-2 py-1 rounded bg-[#166ee1]/15 text-[#166ee1] text-[10px] font-semibold truncate">${esc(m[titleField.id] || 'Item')}</div>`).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderGalleryView(canvas, table, records) {
    const titleField = table.fields.find(f => f.type === 'text') || table.fields[0];
    const attField = table.fields.find(f => f.type === 'attachment');

    canvas.innerHTML = `
      <div class="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        ${records.map(r => {
          const files = attField && Array.isArray(r[attField.id]) ? r[attField.id] : [];
          const firstImg = files.find(f => f.dataUrl && String(f.type || '').startsWith('image/'));
          return `
            <div class="rounded-2xl border ${state.darkMode ? 'border-white/10 bg-[#222630]' : 'border-slate-200 bg-white'} overflow-hidden shadow-2xs flex flex-col">
              <div class="h-36 ${state.darkMode ? 'bg-[#121418]' : 'bg-slate-100'} flex items-center justify-center overflow-hidden">
                ${firstImg
                  ? `<img src="${firstImg.dataUrl}" alt="${esc(firstImg.name)}" class="w-full h-full object-cover">`
                  : `<span class="text-xs font-semibold opacity-50">${esc(files[0]?.name || 'No Attachment Preview')}</span>`
                }
              </div>
              <div class="p-3.5 space-y-1.5">
                <div class="font-bold text-xs">${esc(r[titleField.id] || 'Untitled')}</div>
                <div class="flex items-center justify-between text-[11px] opacity-75">
                  <span>${esc(r.f_status || r.f_pic || '')}</span>
                  ${r.f_budget ? `<span class="font-mono">${esc(formatRupiah(r.f_budget))}</span>` : ''}
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

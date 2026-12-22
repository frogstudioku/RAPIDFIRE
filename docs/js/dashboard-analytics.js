/* Dashboard home dan halaman Analisis. */
'use strict';

  // =======================================================================
  // 9. HOME DASHBOARD & UNIVERSAL ANALYTICS
  // =======================================================================
  function enterWorkspace() {
    if (!isVerifiedUser(firebaseAuth?.currentUser) || !state.isAuthenticated) {
      openAuthModal('signin');
      return;
    }
    switchScreen('screen-home');
    renderHomeDashboard();
  }

  function renderHomeDashboard() {
    syncRoute();
    renderPendingInvitesBanner();
    const userNameEl = document.getElementById('home-user-name');
    const userInitEl = document.getElementById('home-user-initials');
    const dropNameEl = document.getElementById('dropdown-user-name');
    const dropEmailEl = document.getElementById('dropdown-user-email');
    if (userNameEl) userNameEl.textContent = state.user.name;
    if (userInitEl) userInitEl.textContent = state.user.initials;
    if (dropNameEl) dropNameEl.textContent = state.user.name;
    if (dropEmailEl) dropEmailEl.textContent = state.user.email;
    renderUserChip();
    refreshChatButton();

    const wsListEl = document.getElementById('home-workspaces-list');
    const basesGridEl = document.getElementById('home-bases-grid');
    const headingEl = document.getElementById('home-heading');
    const roleBadgeEl = document.getElementById('home-active-role-badge');
    const standardPane = document.getElementById('home-standard-pane');
    const analyticsPane = document.getElementById('home-analytics-pane');
    const query = (document.getElementById('home-search-input')?.value || '').toLowerCase();

    const activeWsForRole = state.activeWorkspaceFilter !== 'ALL'
      ? state.workspaces.find(w => w.id === state.activeWorkspaceFilter)
      : state.workspaces[0];
    const myRole = getCurrentUserRole(activeWsForRole);
    if (roleBadgeEl) roleBadgeEl.textContent = myRole;
    const wsRenameBtn = document.getElementById('home-ws-rename-btn');
    if (wsRenameBtn) {
      wsRenameBtn.dataset.wsId = state.activeWorkspaceFilter;
      wsRenameBtn.classList.toggle('hidden', state.activeWorkspaceFilter === 'ALL' || !canRenameBase(myRole));
    }

    document.querySelectorAll('.home-nav-btn').forEach(btn => {
      const isMatch = state.activeWorkspaceFilter === 'ALL' && btn.dataset.filter === state.homeFilter;
      btn.className = isMatch
        ? 'home-nav-btn w-full flex items-center justify-start gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left bg-blue-50 text-[#166ee1] cursor-pointer'
        : 'home-nav-btn w-full flex items-center justify-start gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left text-slate-700 hover:bg-slate-100 cursor-pointer';
    });

    wsListEl.innerHTML = state.workspaces.map(ws => {
      const active = state.activeWorkspaceFilter === ws.id;
      const wsRole = getCurrentUserRole(ws);
      return `
        <div class="w-full flex items-center justify-between gap-1 px-3 py-2 rounded-xl text-xs transition ${active ? 'bg-blue-50 text-[#166ee1] font-semibold' : 'text-slate-700 hover:bg-slate-100'}">
          <button type="button" data-action="filter-workspace" data-ws-id="${ws.id}" class="flex-1 text-left truncate cursor-pointer">
            ${esc(ws.name)}
          </button>
          <span class="text-[10px] px-1.5 py-0.5 rounded bg-black/5 opacity-75 shrink-0">${esc(wsRole)}</span>
          ${canRenameBase(wsRole) ? `<button type="button" data-action="open-rename-workspace" data-ws-id="${ws.id}" class="p-1 hover:text-[#166ee1] cursor-pointer" title="Rename workspace" aria-label="Rename workspace"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.1 2.1 0 00-3-3L5 17l-1 3z"/></svg></button>` : ''}
          <button type="button" data-action="open-workspace-invite" data-ws-id="${ws.id}" class="p-1 hover:text-[#166ee1] cursor-pointer" title="Undang anggota & atur role">＋</button>
        </div>
      `;
    }).join('');

    if (state.homeFilter === 'analytics' && state.activeWorkspaceFilter === 'ALL') {
      standardPane.classList.add('hidden');
      analyticsPane.classList.remove('hidden');
      populateAnalyticsSelectors();
      renderAnalyticsDashboard();
      return;
    }

    standardPane.classList.remove('hidden');
    analyticsPane.classList.add('hidden');

    if (state.homeFilter === 'templates') {
      headingEl.textContent = 'Templates & AI Apps Gallery';
      const templates = [
        {
          id: 'tpl-marcom-tracker',
          badge: '12 Kolom · Hari Kerja Otomatis',
          name: 'Campaign & Marcom Ticket Tracker (12 Kolom)',
          desc: 'Campaign Name, Brand, Brief (pop-up teks lengkap), Marcom, Status, Nomor Tiket, Turunan, Ticket Accepted, Tanggal, Ticket FA, Komentar & Work Duration (hari kerja dihitung otomatis tanpa Sabtu/Minggu & tanpa angka negatif).',
          color: '#ea580c',
          icon: 'ticket'
        },
        {
          id: 'tpl-ecommerce',
          badge: 'Ecommerce',
          name: 'Ecommerce Campaign & Promo Tracker',
          desc: 'Tab bulanan, tiket marcom, anggaran Rupiah & status produksi.',
          color: '#059669',
          icon: 'bag'
        },
        {
          id: 'tpl-roadmap',
          badge: 'Product Ops',
          name: 'Product Launch & Roadmap OKRs',
          desc: 'Pelacakan milestone rilis, pemilik tugas, dan prioritas bintang.',
          color: '#166ee1',
          icon: 'rocket'
        }
      ];
      if (typeof INDUSTRY_TEMPLATES !== 'undefined') INDUSTRY_TEMPLATES.forEach(t => templates.push({ id: t.id, badge: t.badge + ' · ' + t.cols.length + ' Kolom', name: t.name, desc: t.desc, color: t.color, icon: t.icon }));
      basesGridEl.innerHTML = templates.map(tpl => `
        <div class="tpl-card rounded-2xl bg-white border border-slate-200 hover:border-[#166ee1] shadow-2xs flex flex-col justify-between overflow-hidden">
          <div>
            <div class="tpl-head">
              <span class="tpl-badge">${esc(tpl.badge)}</span>
              <h3 class="tpl-title">${esc(tpl.name)}</h3>
            </div>
            <p class="text-xs text-slate-500 leading-relaxed p-5 pb-4">${esc(tpl.desc)}</p>
          </div>
          <div class="px-5 pb-5">
          <button type="button" data-action="use-template" data-tpl-id="${tpl.id}" data-tpl-name="${esc(tpl.name)}" data-tpl-color="${tpl.color}" data-tpl-icon="${tpl.icon}" class="w-full py-2 rounded-xl bg-[#166ee1] hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer">
            Gunakan Template Ini →
          </button>
          </div>
        </div>
      `).join('');
      return;
    }

    let bases = [...state.bases];
    if (state.activeWorkspaceFilter !== 'ALL') {
      const ws = state.workspaces.find(w => w.id === state.activeWorkspaceFilter);
      headingEl.textContent = ws ? ws.name : 'Workspace';
      bases = bases.filter(b => b.workspaceId === state.activeWorkspaceFilter);
    } else if (state.homeFilter === 'starred') {
      headingEl.textContent = 'Starred Bases';
      bases = bases.filter(b => b.starred);
    } else if (state.homeFilter === 'shared') {
      headingEl.textContent = 'Shared With You';
      bases = bases.filter(b => b.shared);
    } else {
      headingEl.textContent = 'All Workspaces & Bases';
    }

    if (query) {
      bases = bases.filter(b => b.name.toLowerCase().includes(query));
    }

    if (!bases.length) {
      basesGridEl.innerHTML = `
        <div class="col-span-full p-10 rounded-2xl border border-dashed border-slate-300 bg-white text-center space-y-3">
          <div class="text-sm font-bold text-slate-800">Belum ada Base di kategori ini</div>
          <p class="text-xs text-slate-500">Buat Base baru untuk mulai mengelola tabel, lampiran, dan backup Google Drive.</p>
          <button type="button" data-action="open-create-base" class="px-4 py-2 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">+ Create Base</button>
        </div>
      `;
      return;
    }

    basesGridEl.innerHTML = bases.map(b => {
      const ws = getWorkspaceForBase(b);
      const role = getCurrentUserRole(ws);
      const isCreator = canConfigureBase(role);
      const cfg = ensureBaseBackupConfig(b);
      const totalRecs = b.tables.reduce((s, t) => s + t.records.length, 0);
      const baseHex = resolveBaseHex(b.color);

      return `
        <div class="p-5 rounded-2xl bg-white border border-slate-200 hover:border-[#166ee1] hover:shadow-md transition flex flex-col justify-between">
          <div>
            <div class="flex items-start justify-between gap-2 mb-3">
              <div class="flex items-center gap-3 min-w-0">
                <button type="button" data-action="open-customize-base" data-base-id="${b.id}" style="background-color:${baseHex};" class="w-11 h-11 rounded-xl text-white font-bold text-sm flex items-center justify-center shrink-0 hover:scale-105 transition cursor-pointer" title="Ubah Ikon & Warna Base">
                  ${renderBaseIconGraphic(b, 'w-5 h-5')}
                </button>
                <div class="min-w-0">
                  <button type="button" data-action="open-base" data-base-id="${b.id}" class="text-left block w-full cursor-pointer">
                    <h3 class="font-bold text-slate-950 text-sm hover:text-[#166ee1] transition truncate">${esc(b.name)}</h3>
                  </button>
                  <p class="text-[11px] text-slate-400 truncate">${esc(ws ? ws.name : 'Workspace')} · ${b.tables.length} tabel, ${totalRecs} baris</p>
                </div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" data-action="open-customize-base" data-base-id="${b.id}" class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-[#166ee1] text-xs cursor-pointer" title="Ubah Ikon & Warna">✎</button>
                <button type="button" data-action="toggle-star-base" data-base-id="${b.id}" class="p-1.5 rounded-lg hover:bg-slate-100 ${b.starred ? 'text-amber-400' : 'text-slate-300'} cursor-pointer" title="Star Base">★</button>
                ${isCreator ? `
                  <button type="button" data-action="prompt-delete-base" data-base-id="${b.id}" class="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 text-xs cursor-pointer" title="Hapus Base (Khusus Creator)">🗑</button>
                ` : ''}
              </div>
            </div>
          </div>

          <div class="pt-3 mt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            ${isCreator ? `<div class="flex items-center gap-2">
              <input type="checkbox" data-action="card-toggle-gdrive" data-base-id="${b.id}" ${cfg.enabled ? 'checked' : ''} class="w-4 h-4 accent-emerald-600 cursor-pointer">
              <button type="button" data-action="open-gdrive-backup" data-base-id="${b.id}" class="text-xs font-semibold text-slate-700 hover:text-emerald-700 cursor-pointer text-left">
                Google Sheet Backup
                ${cfg.email ? `<span class="block text-[10px] font-normal text-emerald-600 truncate max-w-[130px]" translate="no">${esc(cfg.email)}</span>` : ''}
              </button>
            </div>` : '<div></div>'}

            <div class="flex items-center gap-2">
              <span class="px-2 py-0.5 rounded-lg bg-blue-50 text-[#166ee1] text-[11px] font-bold">${esc(role)}</span>
              <button type="button" data-action="open-base" data-base-id="${b.id}" class="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-[#166ee1] text-white text-xs font-semibold transition cursor-pointer">
                Buka →
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function openCreateWorkspaceModal() {
    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold">Buat Workspace Baru</h3>
          <button type="button" data-action="close-modal" class="text-slate-400 cursor-pointer">✕</button>
        </div>
        <div>
          <label class="block text-xs font-semibold mb-1">Nama Workspace</label>
          <input id="new-ws-name" type="text" placeholder="Contoh: Marketing & Creative Studio 2026" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" data-action="close-modal" class="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer">Batal</button>
          <button type="button" data-action="confirm-create-workspace" class="px-4 py-2 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Buat Workspace</button>
        </div>
      </div>
    `);
  }

  function openCreateBaseModal(prefillName = '', prefillColor = '#166ee1', prefillTemplateId = 'blank', prefillIcon = 'initials') {
    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold">Create a New Base</h3>
          <button type="button" data-action="close-modal" class="text-slate-400 cursor-pointer">✕</button>
        </div>
        <div>
          <label class="block text-xs font-semibold mb-1">Pilih Template Struktur Tabel</label>
          <select id="new-base-template" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="blank" ${prefillTemplateId === 'blank' ? 'selected' : ''}>Standard Project Table (Default)</option>
            <option value="tpl-marcom-tracker" ${prefillTemplateId === 'tpl-marcom-tracker' ? 'selected' : ''}>Campaign &amp; Marcom Ticket Tracker (12 Kolom + Work Duration Hari Kerja)</option>
            ${(typeof INDUSTRY_TEMPLATES !== 'undefined' ? INDUSTRY_TEMPLATES : []).map(t => `<option value="${t.id}" ${prefillTemplateId === t.id ? 'selected' : ''}>${esc(t.badge)} — ${esc(t.name)} (${t.cols.length} Kolom)</option>`).join('')}
          </select>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold mb-1">Nama Base</label>
            <input id="new-base-name" type="text" value="${esc(prefillName)}" placeholder="Contoh: Campaign Tracker 2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1">Pilih Workspace</label>
            <select id="new-base-ws" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              ${state.workspaces.map(w => `<option value="${w.id}">${esc(w.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        ${buildBaseAppearancePickerHtml(prefillColor, prefillIcon, prefillName || 'BASE')}
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-action="close-modal" class="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer">Batal</button>
          <button type="button" data-action="confirm-create-base" class="px-4 py-2 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Create &amp; Open Base</button>
        </div>
      </div>
    `);
  }

  function openAnalyticsScreen(preselectWorkspaceId = 'ALL', preselectBaseId = 'ALL', preselectTableId = '') {
    if (!firebaseAuth?.currentUser || !state.isAuthenticated) {
      openAuthModal('signin');
      return;
    }
    state.isAuthenticated = true;
    state.homeFilter = 'analytics';
    state.activeWorkspaceFilter = 'ALL';
    saveState();
    syncLandingAuthUI();
    switchScreen('screen-home');
    renderHomeDashboard();

    const wsSel = document.getElementById('analytics-ws-select');
    const baseSel = document.getElementById('analytics-base-select');
    if (wsSel && preselectWorkspaceId !== 'ALL') {
      wsSel.value = preselectWorkspaceId;
      syncAnalyticsDependentSelectors();
    }
    if (baseSel && preselectBaseId !== 'ALL') {
      baseSel.value = preselectBaseId;
      syncAnalyticsTableSelector();
    }
    const tblSel = document.getElementById('analytics-table-select');
    if (tblSel && preselectTableId && preselectBaseId !== 'ALL') {
      tblSel.value = `${preselectBaseId}::${preselectTableId}`;
      syncAnalyticsPivotOptions();
    }
    renderAnalyticsDashboard();
  }

  function populateAnalyticsSelectors() {
    const wsSel = document.getElementById('analytics-ws-select');
    wsSel.innerHTML = `<option value="ALL">Semua Workspace (${state.workspaces.length})</option>` +
      state.workspaces.map(w => `<option value="${w.id}">${esc(w.name)}</option>`).join('');
    syncAnalyticsDependentSelectors();
  }

  function syncAnalyticsDependentSelectors() {
    const wsVal = document.getElementById('analytics-ws-select').value;
    const baseSel = document.getElementById('analytics-base-select');
    const filteredBases = wsVal === 'ALL' ? state.bases : state.bases.filter(b => b.workspaceId === wsVal);
    baseSel.innerHTML = `<option value="ALL">Semua Base (${filteredBases.length})</option>` +
      filteredBases.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('');
    syncAnalyticsTableSelector();
  }

  function syncAnalyticsTableSelector() {
    const wsVal = document.getElementById('analytics-ws-select').value;
    const baseVal = document.getElementById('analytics-base-select').value;
    const tblSel = document.getElementById('analytics-table-select');
    let bases = wsVal === 'ALL' ? state.bases : state.bases.filter(b => b.workspaceId === wsVal);
    if (baseVal !== 'ALL') bases = bases.filter(b => b.id === baseVal);

    const tables = [];
    bases.forEach(b => b.tables.forEach(t => tables.push({ id: `${b.id}::${t.id}`, label: `${b.name} — ${t.name}` })));
    tblSel.innerHTML = `<option value="ALL">Semua Tabel (${tables.length})</option>` +
      tables.map(t => `<option value="${t.id}">${esc(t.label)}</option>`).join('');
    syncAnalyticsPivotOptions();
  }

  function syncAnalyticsPivotOptions() {
    const wsVal = document.getElementById('analytics-ws-select').value;
    const baseVal = document.getElementById('analytics-base-select').value;
    const tblVal = document.getElementById('analytics-table-select').value;
    const pivotSel = document.getElementById('analytics-pivot-group');
    const prevVal = pivotSel.value;

    let bases = wsVal === 'ALL' ? state.bases : state.bases.filter(b => b.workspaceId === wsVal);
    if (baseVal !== 'ALL') bases = bases.filter(b => b.id === baseVal);

    const activeTables = [];
    bases.forEach(b => b.tables.forEach(t => {
      if (tblVal !== 'ALL' && tblVal !== `${b.id}::${t.id}`) return;
      activeTables.push(t);
    }));

    const groupableMap = new Map();
    activeTables.forEach(t => {
      t.fields.forEach(f => {
        if (['select', 'collaborator', 'checkbox'].includes(f.type)) {
          const key = `fieldName::${f.name}`;
          if (!groupableMap.has(key)) groupableMap.set(key, f.name);
        }
      });
    });

    const options = [];
    groupableMap.forEach((label, val) => {
      options.push(`<option value="${esc(val)}">Berdasarkan Kolom: ${esc(label)}</option>`);
    });
    options.push(`<option value="table">Berdasarkan Nama Tabel</option>`);
    pivotSel.innerHTML = options.join('');
    if ([...pivotSel.options].some(o => o.value === prevVal)) pivotSel.value = prevVal;
  }

  function renderAnalyticsDashboard() {
    const wsVal = document.getElementById('analytics-ws-select').value;
    const baseVal = document.getElementById('analytics-base-select').value;
    const tblVal = document.getElementById('analytics-table-select').value;
    const pivotGroup = document.getElementById('analytics-pivot-group').value;
    if (typeof anApplyDynamic === 'function') anApplyDynamic();

    let bases = wsVal === 'ALL' ? state.bases : state.bases.filter(b => b.workspaceId === wsVal);
    if (baseVal !== 'ALL') bases = bases.filter(b => b.id === baseVal);

    const selectedTables = [];
    const collectedRows = [];

    bases.forEach(b => {
      b.tables.forEach(t => {
        if (tblVal !== 'ALL' && tblVal !== `${b.id}::${t.id}`) return;
        selectedTables.push({ base: b, table: t });

        const currencyFields = t.fields.filter(f => f.type === 'currency');
        const numberFields = t.fields.filter(f => f.type === 'number');
        const statusField = t.fields.find(f => f.id === 'f_status' || f.name.toLowerCase() === 'status') || t.fields.find(f => f.type === 'select');
        const picField = t.fields.find(f => f.type === 'collaborator') ||
          t.fields.find(f => ['marcom', 'pic', 'designed by', 'assignee'].includes(f.name.toLowerCase()));
        const primaryField = t.fields.find(f => ['text', 'longtext'].includes(f.type)) || t.fields[0];

        t.records.forEach((rec, rIdx) => {
          let rowCurrency = 0;
          currencyFields.forEach(cf => { rowCurrency += Number(rec[cf.id]) || 0; });
          let rowNumberSum = 0;
          numberFields.forEach(nf => { rowNumberSum += Number(rec[nf.id]) || 0; });

          const fieldValuesByName = {};
          t.fields.forEach(f => {
            if (f.type === 'formula') fieldValuesByName[f.name] = evaluateFormula(f.formula, rec, t, f);
            else if (f.type === 'checkbox') fieldValuesByName[f.name] = rec[f.id] ? 'Ya' : 'Tidak';
            else if (Array.isArray(rec[f.id])) fieldValuesByName[f.name] = rec[f.id].map(x => (typeof x === 'object' ? x.name : x)).join(', ');
            else fieldValuesByName[f.name] = rec[f.id] ?? '';
          });

          collectedRows.push({
            baseName: b.name,
            tableName: t.name,
            title: primaryField ? (rec[primaryField.id] || `Baris #${rIdx + 1}`) : `Baris #${rIdx + 1}`,
            status: statusField ? (rec[statusField.id] || 'Kosong') : 'Tanpa Kolom Status',
            pic: picField ? (rec[picField.id] || 'Belum Ditentukan') : 'Tanpa Kolom PIC',
            picLabel: picField ? picField.name : 'PIC',
            currencySum: rowCurrency,
            numberSum: rowNumberSum,
            fieldValuesByName
          });
        });
      });
    });

    const totalRecords = collectedRows.length;
    const totalFieldsCount = selectedTables.reduce((s, item) => s + item.table.fields.length, 0);
    const hasAnyCurrency = selectedTables.some(item => item.table.fields.some(f => f.type === 'currency'));
    const hasAnyNumber = selectedTables.some(item => item.table.fields.some(f => f.type === 'number'));
    const totalCurrency = collectedRows.reduce((s, r) => s + r.currencySum, 0);
    const avgCurrency = totalRecords ? Math.round(totalCurrency / totalRecords) : 0;
    const totalNumber = collectedRows.reduce((s, r) => s + r.numberSum, 0);
    const doneCount = collectedRows.filter(r => ['done', 'fa', 'selesai', 'approved'].includes(String(r.status).toLowerCase())).length;
    const donePct = totalRecords ? Math.round((doneCount / totalRecords) * 100) : 0;

    const secondKpiHtml = hasAnyCurrency
      ? `<div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div class="text-[11px] font-semibold text-slate-400 uppercase">Akumulasi Anggaran (Rp)</div>
          <div class="text-xl sm:text-2xl font-extrabold text-[#166ee1] mt-1">${formatRupiah(totalCurrency)}</div>
          <div class="text-[11px] text-slate-500 mt-1">Rata-rata ${formatRupiah(avgCurrency)} / baris</div>
        </div>`
      : (hasAnyNumber
        ? `<div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div class="text-[11px] font-semibold text-slate-400 uppercase">Total Numerik Tabel</div>
            <div class="text-2xl font-extrabold text-[#166ee1] mt-1">${totalNumber.toLocaleString('id-ID')}</div>
            <div class="text-[11px] text-slate-500 mt-1">Sesuai kolom angka pada tabel</div>
          </div>`
        : `<div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div class="text-[11px] font-semibold text-slate-400 uppercase">Struktur Kolom Aktif</div>
            <div class="text-2xl font-extrabold text-[#166ee1] mt-1">${totalFieldsCount} Kolom</div>
            <div class="text-[11px] text-slate-500 mt-1">Tabel tanpa kolom anggaran</div>
          </div>`);

    document.getElementById('analytics-kpi-row').innerHTML = `
      <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div class="text-[11px] font-semibold text-slate-400 uppercase">Total Records Teranalisis</div>
        <div class="text-2xl font-extrabold text-slate-950 mt-1">${totalRecords}</div>
        <div class="text-[11px] text-slate-500 mt-1">Dari ${selectedTables.length} tabel aktif</div>
      </div>
      ${secondKpiHtml}
      <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div class="text-[11px] font-semibold text-slate-400 uppercase">Tingkat Penyelesaian</div>
        <div class="text-2xl font-extrabold text-emerald-600 mt-1">${donePct}%</div>
        <div class="text-[11px] text-slate-500 mt-1">${doneCount} dari ${totalRecords} selesai</div>
      </div>
      <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div class="text-[11px] font-semibold text-slate-400 uppercase">Cakupan Base &amp; Kolom</div>
        <div class="text-2xl font-extrabold text-slate-950 mt-1">${bases.length} Base</div>
        <div class="text-[11px] text-slate-500 mt-1">${totalFieldsCount} kolom terverifikasi</div>
      </div>
    `;

    const statusMap = {};
    const picCountMap = {};
    const picCurrencyMap = {};
    collectedRows.forEach(r => {
      statusMap[r.status] = (statusMap[r.status] || 0) + 1;
      picCountMap[r.pic] = (picCountMap[r.pic] || 0) + 1;
      picCurrencyMap[r.pic] = (picCurrencyMap[r.pic] || 0) + r.currencySum;
    });

    document.getElementById('analytics-panels').innerHTML = `
      <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <h4 class="text-sm font-bold text-slate-950 mb-4">Distribusi Status Baris</h4>
        <div class="space-y-3">
          ${Object.entries(statusMap).map(([st, cnt]) => {
            const pct = totalRecords ? Math.round((cnt / totalRecords) * 100) : 0;
            return `<div><div class="flex justify-between text-xs font-semibold mb-1"><span>${esc(st)}</span><span>${cnt} (${pct}%)</span></div><div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bg-[#166ee1]" style="width:${pct}%"></div></div></div>`;
          }).join('') || '<p class="text-xs text-slate-400">Tidak ada data.</p>'}
        </div>
      </div>
      <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <h4 class="text-sm font-bold text-slate-950 mb-4">${hasAnyCurrency ? 'Alokasi Anggaran per PIC' : 'Distribusi Beban Kerja per PIC'}</h4>
        <div class="space-y-3">
          ${(hasAnyCurrency ? Object.entries(picCurrencyMap) : Object.entries(picCountMap)).map(([pic, val]) => {
            const totalBase = hasAnyCurrency ? totalCurrency : totalRecords;
            const pct = totalBase ? Math.round((val / totalBase) * 100) : 0;
            return `<div><div class="flex justify-between text-xs font-semibold mb-1"><span>${esc(pic)}</span><span class="font-mono">${hasAnyCurrency ? formatRupiah(val) : val + ' baris'} (${pct}%)</span></div><div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bg-emerald-500" style="width:${pct}%"></div></div></div>`;
          }).join('') || '<p class="text-xs text-slate-400">Tidak ada data.</p>'}
        </div>
      </div>
    `;

    const pivotBuckets = {};
    collectedRows.forEach(r => {
      let key = r.status;
      if (pivotGroup === 'table') key = `${r.baseName} · ${r.tableName}`;
      else if (pivotGroup.startsWith('fieldName::')) {
        const fname = pivotGroup.replace('fieldName::', '');
        key = (r.fieldValuesByName[fname] !== undefined && String(r.fieldValuesByName[fname]).trim() !== '')
          ? String(r.fieldValuesByName[fname]) : '(Kosong)';
      }
      if (!pivotBuckets[key]) pivotBuckets[key] = { count: 0, currencySum: 0, numberSum: 0 };
      pivotBuckets[key].count++;
      pivotBuckets[key].currencySum += r.currencySum;
      pivotBuckets[key].numberSum += r.numberSum;
    });

    document.getElementById('analytics-pivot-container').innerHTML = `
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="border-b border-slate-200 bg-slate-50 text-slate-600">
            <th class="py-2.5 px-3 font-bold">Dimensi Pengelompokan</th>
            <th class="py-2.5 px-3 font-bold text-right">Jumlah Record</th>
            <th class="py-2.5 px-3 font-bold text-right">Porsi (%)</th>
            ${hasAnyCurrency ? '<th class="py-2.5 px-3 font-bold text-right">Total Anggaran (Rp)</th>' : ''}
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${Object.entries(pivotBuckets).map(([label, d]) => `
            <tr class="hover:bg-slate-50">
              <td class="py-2.5 px-3 font-semibold text-slate-900">${esc(label)}</td>
              <td class="py-2.5 px-3 text-right font-mono">${d.count}</td>
              <td class="py-2.5 px-3 text-right font-mono">${totalRecords ? Math.round((d.count / totalRecords) * 100) : 0}%</td>
              ${hasAnyCurrency ? `<td class="py-2.5 px-3 text-right font-mono font-bold text-[#166ee1]">${formatRupiah(d.currencySum)}</td>` : ''}
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    document.getElementById('analytics-schema-badge').textContent = `${selectedTables.length} Tabel · ${totalFieldsCount} Kolom · ${totalRecords} Baris`;
    document.getElementById('analytics-detailed-report').innerHTML = selectedTables.map(({ base, table }) => `
      <div class="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-xs font-bold text-[#166ee1]">${esc(base.name)}</div>
            <h5 class="text-sm font-extrabold text-slate-900">${esc(table.name)} (${table.records.length} baris)</h5>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${table.fields.map(f => `<span class="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-semibold text-slate-600">${esc(f.name)} <em class="not-italic text-slate-400">(${esc(f.type)})</em></span>`).join('')}
          </div>
        </div>
        <div class="overflow-x-auto bg-white rounded-lg border border-slate-200">
          <table class="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr class="bg-slate-100 text-slate-600 border-b border-slate-200">
                <th class="py-2 px-2.5 font-bold">#</th>
                ${table.fields.map(f => `<th class="py-2 px-2.5 font-bold whitespace-nowrap">${esc(f.name)}</th>`).join('')}
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${table.records.map((rec, idx) => `
                <tr class="hover:bg-slate-50">
                  <td class="py-2 px-2.5 text-slate-400 font-mono">${idx + 1}</td>
                  ${table.fields.map(f => {
                    let valDisplay = '';
                    if (f.type === 'formula') valDisplay = evaluateFormula(f.formula, rec, table, f);
                    else if (f.type === 'currency') valDisplay = formatRupiah(rec[f.id]);
                    else if (f.type === 'checkbox') valDisplay = rec[f.id] ? '✓ Ya' : '☐ Tidak';
                    else if (Array.isArray(rec[f.id])) valDisplay = rec[f.id].map(x => (typeof x === 'object' ? x.name : x)).join(', ');
                    else valDisplay = rec[f.id] ?? '';
                    return `<td class="py-2 px-2.5 text-slate-800 max-w-[220px] truncate" title="${esc(valDisplay)}">${esc(valDisplay)}</td>`;
                  }).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `).join('');
  }

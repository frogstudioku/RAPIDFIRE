/* Mesin backup Google Drive (format Google Sheet per base). */
'use strict';

  // =======================================================================
  // 4. GOOGLE DRIVE AUTOMATIC BACKUP ENGINE (GOOGLE SHEET FORMAT PER BASE)
  // =======================================================================
  function ensureBaseBackupConfig(base) {
    if (!base.googleDriveBackup) {
      base.googleDriveBackup = {
        enabled: false,
        email: '',
        sheetName: `[Firetable Backup] ${base.name}`,
        sheetId: '',
        lastSyncedAt: '',
        syncCount: 0,
        logs: []
      };
    }
    return base.googleDriveBackup;
  }

  function buildGoogleSheetPayload(base) {
    const cfg = ensureBaseBackupConfig(base);
    return {
      format: 'application/vnd.google-apps.spreadsheet',
      sheetTitle: cfg.sheetName || `[Firetable Backup] ${base.name}`,
      driveEmail: cfg.email || '',
      baseId: base.id,
      baseName: base.name,
      syncedAt: nowTimestamp(),
      sheets: base.tables.map((tbl, idx) => {
        const headers = tbl.fields.map(f => f.name);
        const rows = tbl.records.map(rec => tbl.fields.map(f => {
          if (f.type === 'formula') return evaluateFormula(f.formula, rec, tbl, f);
          if (f.type === 'currency') return formatRupiah(rec[f.id]);
          if (f.type === 'checkbox') return rec[f.id] ? 'TRUE' : 'FALSE';
          if (Array.isArray(rec[f.id])) {
            return rec[f.id].map(x => (typeof x === 'object' ? x.name : x)).join(', ');
          }
          return rec[f.id] ?? '';
        }));
        return {
          sheetId: idx + 1,
          title: tbl.name,
          hidden: Boolean(tbl.hidden),
          rowCount: rows.length + 1,
          colCount: headers.length,
          headers,
          rows
        };
      })
    };
  }

  // ---------------------------------------------------------------------
  // Google OAuth (Google Identity Services) + Drive/Sheets API. Hanya CREATOR.
  // Scope drive.file: aplikasi hanya dapat membuka file yang ia buat sendiri.
  // Token disimpan di memori saja (tidak pernah ditulis ke Firestore/localStorage).
  // ---------------------------------------------------------------------
  const GD = { token: '', exp: 0, email: '', tc: null, pending: null, timers: {}, busy: {}, again: {} };
  const GD_SCOPE = 'https://www.googleapis.com/auth/drive.file';

  function gdIsCreator(base) {
    const ws = base && getWorkspaceForBase(base);
    return !!ws && getCurrentUserRole(ws) === 'Creator';
  }
  function gdConfigured() { return !!(typeof GDRIVE_CONFIG !== 'undefined' && GDRIVE_CONFIG.clientId); }
  function gdLibReady() { return !!(window.google && google.accounts && google.accounts.oauth2); }
  function gdConnected() { return !!GD.token && Date.now() < GD.exp - 30000; }

  function gdConnect() {
    return new Promise((resolve, reject) => {
      if (!gdConfigured()) return reject(new Error('NO_CLIENT_ID'));
      if (!gdLibReady()) return reject(new Error('NO_LIB'));
      GD.pending = { resolve, reject };
      if (!GD.tc) {
        GD.tc = google.accounts.oauth2.initTokenClient({
          client_id: GDRIVE_CONFIG.clientId,
          scope: GD_SCOPE,
          callback: async (r) => {
            const p = GD.pending; GD.pending = null;
            if (!p) return;
            if (r.error || !r.access_token) return p.reject(new Error(r.error_description || r.error || 'DENIED'));
            GD.token = r.access_token;
            GD.exp = Date.now() + (Number(r.expires_in) || 3600) * 1000;
            try {
              const me = await gdApi('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)');
              GD.email = (me.user && me.user.emailAddress) || '';
            } catch (e) { GD.email = ''; }
            p.resolve(GD.email);
          },
          error_callback: (err) => {
            const p = GD.pending; GD.pending = null;
            if (p) p.reject(new Error((err && err.type) || 'POPUP_CLOSED'));
          }
        });
      }
      GD.tc.requestAccessToken({ prompt: GD.email ? '' : 'consent' });
    });
  }

  function gdDisconnect() {
    try { if (GD.token && gdLibReady()) google.accounts.oauth2.revoke(GD.token, () => { }); } catch (e) { /* abaikan */ }
    GD.token = ''; GD.exp = 0; GD.email = '';
  }

  async function gdApi(url, opts = {}) {
    const res = await fetch(url, {
      ...opts,
      headers: { Authorization: 'Bearer ' + GD.token, ...(opts.body ? { 'Content-Type': 'application/json' } : {}), ...(opts.headers || {}) }
    });
    if (res.status === 401) { GD.token = ''; GD.exp = 0; }
    if (!res.ok) {
      let msg = res.statusText;
      try { const j = await res.json(); msg = (j.error && (j.error.message || j.error)) || msg; } catch (e) { /* abaikan */ }
      const err = new Error(String(msg)); err.status = res.status; throw err;
    }
    return res.status === 204 ? {} : res.json();
  }

  const gdQ = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const gdTab = (t, i, used) => {
    let n = String(t || 'Sheet' + (i + 1)).replace(/[\\/?*[\]:]/g, '_').slice(0, 90) || 'Sheet' + (i + 1);
    let k = n, c = 2; while (used.has(k.toLowerCase())) k = n + ' (' + (c++) + ')';
    used.add(k.toLowerCase()); return k;
  };

  async function gdEnsureFolder(cfg) {
    if (cfg.folderId) {
      try { const f = await gdApi('https://www.googleapis.com/drive/v3/files/' + cfg.folderId + '?fields=id,trashed'); if (f && !f.trashed) return cfg.folderId; } catch (e) { /* buat ulang */ }
    }
    const name = GDRIVE_CONFIG.folderName || 'Firetable Backup';
    const q = encodeURIComponent(`name='${gdQ(name)}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
    const found = await gdApi('https://www.googleapis.com/drive/v3/files?fields=files(id)&q=' + q);
    if (found.files && found.files[0]) return (cfg.folderId = found.files[0].id);
    const made = await gdApi('https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder' }) });
    return (cfg.folderId = made.id);
  }

  async function gdBackupBase(base, reason) {
    const cfg = ensureBaseBackupConfig(base);
    const payload = buildGoogleSheetPayload(base);
    const folderId = await gdEnsureFolder(cfg);
    const title = cfg.sheetName || `[Firetable Backup] ${base.name}`;
    let meta = null;
    if (cfg.sheetId) {
      try { meta = await gdApi(`https://sheets.googleapis.com/v4/spreadsheets/${cfg.sheetId}?fields=sheets.properties(sheetId,title)`); }
      catch (e) { if (e.status !== 404 && e.status !== 403) throw e; cfg.sheetId = ''; }
    }
    if (!cfg.sheetId) {
      const made = await gdApi('https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', body: JSON.stringify({ name: title, mimeType: 'application/vnd.google-apps.spreadsheet', parents: [folderId] }) });
      cfg.sheetId = made.id;
      meta = await gdApi(`https://sheets.googleapis.com/v4/spreadsheets/${cfg.sheetId}?fields=sheets.properties(sheetId,title)`);
    } else if (cfg.sheetName === undefined) { /* nama file tidak diubah */ }

    // Samakan tab: satu tab per tabel.
    const used = new Set();
    const wanted = payload.sheets.map((sh, i) => ({ sh, name: gdTab(sh.title, i, used) }));
    const existing = (meta.sheets || []).map(x => x.properties);
    const have = new Set(existing.map(x => x.title));
    const missing = wanted.filter(w => !have.has(w.name));
    const spare = existing.filter(x => !wanted.some(w => w.name === x.title));
    const reqs = [];
    missing.forEach(w => {
      const sp = spare.shift();
      if (sp) reqs.push({ updateSheetProperties: { properties: { sheetId: sp.sheetId, title: w.name }, fields: 'title' } });
      else reqs.push({ addSheet: { properties: { title: w.name } } });
    });
    if (reqs.length) await gdApi(`https://sheets.googleapis.com/v4/spreadsheets/${cfg.sheetId}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests: reqs }) });

    const cut = v => { const s = (v === null || v === undefined) ? '' : v; return typeof s === 'string' && s.length > 49000 ? s.slice(0, 49000) : s; };
    const rng = n => `'${n.replace(/'/g, "''")}'`;
    await gdApi(`https://sheets.googleapis.com/v4/spreadsheets/${cfg.sheetId}/values:batchClear`, { method: 'POST', body: JSON.stringify({ ranges: wanted.map(w => rng(w.name)) }) });
    await gdApi(`https://sheets.googleapis.com/v4/spreadsheets/${cfg.sheetId}/values:batchUpdate`, {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',   // RAW: isi sel yang diawali "=" tidak dijalankan sebagai rumus
        data: wanted.map(w => ({ range: rng(w.name) + '!A1', values: [w.sh.headers, ...w.sh.rows].map(r => r.map(cut)) }))
      })
    });

    cfg.sheetUrl = 'https://docs.google.com/spreadsheets/d/' + cfg.sheetId;
    cfg.email = GD.email || cfg.email || '';
    cfg.lastSyncedAt = nowTimestamp();
    cfg.syncCount = (cfg.syncCount || 0) + 1;
    cfg.logs = [`${cfg.lastSyncedAt} · ${reason || 'Backup'}`, ...(cfg.logs || [])].slice(0, 20);
    cfg.lastError = '';
    return cfg;
  }

  // Jalankan backup (tunggal per base; perubahan yang masuk saat berjalan -> diulang sekali).
  async function gdRunBackup(baseId, reason) {
    const base = state.bases.find(b => b.id === baseId);
    if (!base || !gdIsCreator(base) || !gdConnected()) return false;
    if (GD.busy[baseId]) { GD.again[baseId] = reason; return false; }
    GD.busy[baseId] = true;
    try {
      await gdBackupBase(base, reason);
      saveState();
      return true;
    } catch (e) {
      const cfg = ensureBaseBackupConfig(base);
      cfg.lastError = String(e.message || e).slice(0, 200);
      saveState();
      throw e;
    } finally {
      GD.busy[baseId] = false;
      const again = GD.again[baseId]; delete GD.again[baseId];
      if (again) gdScheduleSync(baseId, again);
      if (document.getElementById('gdrive-modal-root')) openGoogleDriveModal(baseId);
    }
  }

  function gdScheduleSync(baseId, reason) {
    clearTimeout(GD.timers[baseId]);
    GD.timers[baseId] = setTimeout(() => { gdRunBackup(baseId, reason).catch(() => { }); }, 6000);
  }

  function syncBaseToGoogleDrive(baseId, reason = 'Perubahan data base', showNotify = false) {
    const base = state.bases.find(b => b.id === baseId);
    if (!base) return null;
    saveState();
    const cfg = ensureBaseBackupConfig(base);
    if (cfg.enabled && gdIsCreator(base)) {
      if (gdConnected()) gdScheduleSync(baseId, reason);
      else if (showNotify) showToast('Connect your Google account first to back up to Google Drive');
    }
    return buildGoogleSheetPayload(base);
  }

  // Perubahan dari anggota lain: Creator yang sedang terhubung ikut mem-backup-nya.
  function gdriveRemoteChanged(baseId) {
    const base = state.bases.find(b => b.id === baseId);
    if (base && ensureBaseBackupConfig(base).enabled && gdIsCreator(base) && gdConnected()) gdScheduleSync(baseId, 'Changes from a team member');
  }

  async function gdBackupNowClicked(baseId, connectFirst) {
    const base = state.bases.find(b => b.id === baseId);
    if (!base) return;
    if (!gdIsCreator(base)) return showToast('Only the Creator can back up to Google Drive');
    try {
      if (!gdConnected()) {
        if (!connectFirst) return;
        await gdConnect();
      }
      showToast('Backing up to Google Drive…');
      await gdRunBackup(baseId, 'Manual backup');
      showToast('Backup saved to Google Drive');
    } catch (e) {
      showToast(gdErrText(e));
    }
    if (document.getElementById('gdrive-modal-root')) openGoogleDriveModal(baseId);
  }

  function gdErrText(e) {
    const m = String((e && e.message) || e);
    if (m === 'NO_CLIENT_ID') return 'Google Client ID is not set (see README)';
    if (m === 'NO_LIB') return 'Google sign-in library could not load. Check your connection or ad blocker.';
    if (/popup_closed|POPUP_CLOSED|access_denied|DENIED/i.test(m)) return 'Google sign-in was cancelled';
    if (/has not been used|disabled|accessNotConfigured/i.test(m)) return 'Enable the Google Drive API and Google Sheets API in Google Cloud Console';
    return 'Google Drive backup failed: ' + m.slice(0, 120);
  }

  function downloadGoogleSheetWorkbook(baseId) {
    const base = state.bases.find(b => b.id === baseId);
    if (!base) return;
    const payload = syncBaseToGoogleDrive(base.id, 'Unduh file spreadsheet Google Sheet', false) || buildGoogleSheetPayload(base);
    const worksheetXml = payload.sheets.map(sh => {
      const allRows = [sh.headers, ...sh.rows];
      const xmlRows = allRows.map(r => `<Row>${r.map(cell => `<Cell><Data ss:Type="String">${esc(cell)}</Data></Cell>`).join('')}</Row>`).join('');
      const safeName = String(sh.title || 'Sheet').replace(/[\\/?*[\]:]/g, '_').slice(0, 31);
      return `<Worksheet ss:Name="${esc(safeName)}"><Table>${xmlRows}</Table></Worksheet>`;
    }).join('');

    const xlsContent = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
${worksheetXml}
</Workbook>`;

    const blob = new Blob([xlsContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${payload.sheetTitle.replace(/\s+/g, '_')}.xls`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`File Google Sheet "${payload.sheetTitle}.xls" diunduh`);
  }

  function openGoogleDriveModal(baseId) {
    const base = state.bases.find(b => b.id === baseId) || getActiveBase();
    if (!base) return;
    if (!gdIsCreator(base)) return showToast('Only the Creator can manage Google Drive backup');
    const cfg = ensureBaseBackupConfig(base);
    const payload = buildGoogleSheetPayload(base);
    if (activeGdriveSheetPreviewTab >= payload.sheets.length) activeGdriveSheetPreviewTab = 0;
    const activeSheet = payload.sheets[activeGdriveSheetPreviewTab] || { title: 'Sheet 1', headers: [], rows: [] };
    const conn = gdConnected();
    const driveIcon = '<svg class="w-4 h-4 inline-block shrink-0" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true"><path d="M13.2,39H24.35l-7.8-13.5H11.1L8.2,30.45q-0.75,1.3-0.75,2.82T8.2,36.12t2.1,2.1T13.2,39ZM24,32.3l3.95-6.8H20l4,6.8ZM12.8,22.5H29.7l2.7-4.7l-3.45-5.95q-0.75-1.3-2.06-2.08T24,9q-1.55,0-2.88,0.75T19,11.85L12.8,22.5ZM25.7,42H13.2q-2.38,0-4.42-1.17T5.57,37.6T4.4,33.25T5.55,28.9L16.4,10.35q1.2-2.05,3.2-3.2T23.98,6t4.4,1.16t3.18,3.19L40.4,25.5q-0.87-0.09-1.76-0.12T36.9,25.45l-2.75-4.7L29.3,29.1q-1.9,1.8-2.97,4.25t-1.08,5.3q0,0.85,0.1,1.7T25.7,42ZM37,46V40H31V37h6V31h3v6h6v3H40v6H37ZM34.15,20.75Z"/></svg>';

    let connectBlock;
    if (!gdConfigured()) {
      connectBlock = `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
        <div class="font-bold">Google Client ID is not set</div>
        <div>Create an OAuth Client ID in Google Cloud Console, enable the Google Drive API and Google Sheets API, then paste the Client ID into js/gdrive-config.js. Step-by-step guide: README, section "Google Drive backup".</div></div>`;
    } else if (conn) {
      connectBlock = `<div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
        <div class="text-xs"><div class="font-bold text-emerald-800">Connected to Google</div><div class="text-emerald-700 font-mono" translate="no">${esc(GD.email || cfg.email || 'Google account')}</div></div>
        <button type="button" data-action="gdrive-disconnect" data-base-id="${base.id}" class="px-3 py-1.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-100 text-emerald-800 text-xs font-semibold cursor-pointer">Disconnect</button></div>`;
    } else {
      connectBlock = `<div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
        <div class="text-xs"><div class="font-bold text-slate-800">Not connected</div><div class="text-slate-500">Only the workspace Creator can connect a Google account. Access is limited to files Firetable creates.${cfg.email ? ` Last used: <span class="font-mono" translate="no">${esc(cfg.email)}</span>` : ''}</div></div>
        <button type="button" data-action="gdrive-connect" data-base-id="${base.id}" class="px-3.5 py-1.5 rounded-xl bg-[#166ee1] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shrink-0">Connect Google</button></div>`;
    }

    openModal(`
      <div id="gdrive-modal-root" class="space-y-4">
        <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold mb-1">
              <span class="inline-flex items-center gap-2">${driveIcon}<span>Google Drive → Google Sheet Backup</span></span>
            </div>
            <h3 class="text-base font-bold text-slate-950" translate="no">${esc(base.name)}</h3>
            <p class="text-xs text-slate-500">While connected, every change is saved to a Google Sheet in your Drive folder “${esc((typeof GDRIVE_CONFIG !== 'undefined' && GDRIVE_CONFIG.folderName) || 'Firetable Backup')}” (one tab per table).</p>
          </div>
          <button type="button" data-action="close-modal" class="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
        </div>

        ${connectBlock}

        <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <label class="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200 cursor-pointer">
            <div>
              <div class="text-xs font-bold text-slate-900">Automatic backup</div>
              <div class="text-[11px] text-slate-500">Back up a few seconds after records, columns or tables change (while this browser stays connected to Google).</div>
            </div>
            <input id="gdrive-enabled-checkbox" data-action="gdrive-toggle" data-base-id="${base.id}" type="checkbox" ${cfg.enabled ? 'checked' : ''} class="w-4 h-4 accent-emerald-600 cursor-pointer">
          </label>
          ${cfg.enabled && !conn && gdConfigured() ? '<div class="text-[11px] text-amber-700">Automatic backup is on, but Google is not connected in this browser session. Click “Connect Google” to resume.</div>' : ''}
          ${cfg.lastError ? `<div class="text-[11px] text-rose-600" translate="no">${esc(cfg.lastError)}</div>` : ''}

          <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div class="text-[11px] text-slate-600">
              <span class="font-semibold">Google Sheet:</span>
              <span class="font-mono text-emerald-700" translate="no">${esc(cfg.sheetName || payload.sheetTitle)}</span>
              ${cfg.lastSyncedAt ? `<span class="text-slate-400"> · Sync: ${esc(cfg.lastSyncedAt)}</span>` : ''}
            </div>
            <div class="flex items-center gap-2">
              <button type="button" data-action="gdrive-backup-now" data-base-id="${base.id}" class="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">Back up now</button>
              ${cfg.sheetUrl ? `<a href="${esc(cfg.sheetUrl)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold">Open in Google Drive ↗</a>` : ''}
              <button type="button" data-action="download-gsheet" data-base-id="${base.id}" class="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold cursor-pointer">⬇ Download .XLS</button>
            </div>
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-800">Google Sheet preview (${payload.sheets.length} table tabs)</span>
            <span class="text-[11px] font-mono text-slate-400" translate="no">${esc(cfg.sheetId || 'Not linked yet')}</span>
          </div>
          <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
            ${payload.sheets.map((sh, i) => `
              <button type="button" data-action="switch-gdrive-sheet-tab" data-base-id="${base.id}" data-tab-idx="${i}" class="px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${i === activeGdriveSheetPreviewTab ? 'bg-[#166ee1] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}" translate="no">
                ${esc(sh.title)} (${sh.rows.length})
              </button>
            `).join('')}
          </div>
          <div class="overflow-x-auto rounded-xl border border-slate-200 max-h-48">
            <table class="w-full text-left border-collapse text-[11px]">
              <thead class="bg-slate-100 text-slate-700 sticky top-0">
                <tr>${activeSheet.headers.map(h => `<th class="py-2 px-2.5 border-b border-r border-slate-200 font-bold whitespace-nowrap" translate="no">${esc(h)}</th>`).join('')}</tr>
              </thead>
              <tbody class="divide-y divide-slate-100 bg-white" translate="no">
                ${activeSheet.rows.slice(0, 50).map(r => `<tr>${r.map(c => `<td class="py-1.5 px-2.5 border-r border-slate-100 whitespace-nowrap">${esc(c)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${Math.max(1, activeSheet.headers.length)}" class="py-4 text-center text-slate-400">No rows in this tab yet</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        ${(cfg.logs && cfg.logs.length) ? `
          <div class="space-y-1">
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Backup log</div>
            <div class="p-2.5 rounded-xl bg-slate-900 text-emerald-300 font-mono text-[10px] space-y-1 max-h-24 overflow-y-auto" translate="no">
              ${cfg.logs.map(l => `<div>✓ ${esc(l)}</div>`).join('')}
            </div>
          </div>` : ''}
      </div>
    `);
  }

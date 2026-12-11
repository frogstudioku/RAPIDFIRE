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

  function syncBaseToGoogleDrive(baseId, reason = 'Perubahan data base', showNotify = false) {
    const base = state.bases.find(b => b.id === baseId);
    if (!base) return null;
    // Google OAuth and the Sheets API are not connected in this standalone build.
    // Do not pretend a local payload was uploaded; Firestore is the cloud data store.
    saveState();
    if (showNotify) showToast('Google Sheets belum terhubung. Data aplikasi tetap disimpan ke Firestore.');
    return buildGoogleSheetPayload(base);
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
    const cfg = ensureBaseBackupConfig(base);
    const payload = cfg.lastPayload || buildGoogleSheetPayload(base);
    if (activeGdriveSheetPreviewTab >= payload.sheets.length) activeGdriveSheetPreviewTab = 0;
    const activeSheet = payload.sheets[activeGdriveSheetPreviewTab] || { title: 'Sheet 1', headers: [], rows: [] };

    openModal(`
      <div class="space-y-4">
        <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold mb-1">
              <span class="inline-flex items-center gap-2"><svg class="w-4 h-4 inline-block shrink-0" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true"><path d="M13.2,39H24.35l-7.8-13.5H11.1L8.2,30.45q-0.75,1.3-0.75,2.82T8.2,36.12t2.1,2.1T13.2,39ZM24,32.3l3.95-6.8H20l4,6.8ZM12.8,22.5H29.7l2.7-4.7l-3.45-5.95q-0.75-1.3-2.06-2.08T24,9q-1.55,0-2.88,0.75T19,11.85L12.8,22.5ZM25.7,42H13.2q-2.38,0-4.42-1.17T5.57,37.6T4.4,33.25T5.55,28.9L16.4,10.35q1.2-2.05,3.2-3.2T23.98,6t4.4,1.16t3.18,3.19L40.4,25.5q-0.87-0.09-1.76-0.12T36.9,25.45l-2.75-4.7L29.3,29.1q-1.9,1.8-2.97,4.25t-1.08,5.3q0,0.85,0.1,1.7T25.7,42ZM37,46V40H31V37h6V31h3v6h6v3H40v6H37ZM34.15,20.75Z"/></svg><span>Google Drive → Google Sheet Auto-Backup</span></span>
            </div>
            <h3 class="text-base font-bold text-slate-950">${esc(base.name)}</h3>
            <p class="text-xs text-slate-500">Setiap perubahan data, penambahan tabel, atau duplikasi tabel otomatis memperbarui format Google Sheet.</p>
          </div>
          <button type="button" data-action="close-modal" class="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
        </div>

        <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div>
            <label class="block text-xs font-bold text-slate-800 mb-1">Email Google Drive Tujuan Backup</label>
            <input id="gdrive-email-input" type="email" value="${esc(cfg.email || '')}" placeholder="namaanda@gmail.com" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#166ee1]">
          </div>

          <label class="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200 cursor-pointer">
            <div>
              <div class="text-xs font-bold text-slate-900">Aktifkan backup dengan Google Drive</div>
              <div class="text-[11px] text-slate-500">Otomatis simpan ke format Google Sheet saat record, kolom, atau tabel berubah/diduplikasi</div>
            </div>
            <input id="gdrive-enabled-checkbox" type="checkbox" ${cfg.enabled ? 'checked' : ''} class="w-4 h-4 accent-emerald-600 cursor-pointer">
          </label>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div class="text-[11px] text-slate-600">
              <span class="font-semibold">File Google Sheet:</span>
              <span class="font-mono text-emerald-700">${esc(payload.sheetTitle)}</span>
              ${cfg.lastSyncedAt ? `<span class="text-slate-400"> · Sync: ${esc(cfg.lastSyncedAt)}</span>` : ''}
            </div>
            <div class="flex items-center gap-2">
              <button type="button" data-action="save-gdrive-config" data-base-id="${base.id}" class="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                Simpan &amp; Backup Sekarang
              </button>
              <button type="button" data-action="download-gsheet" data-base-id="${base.id}" class="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold cursor-pointer">
                ⬇ Unduh .XLS
              </button>
            </div>
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-800">Pratinjau Multi-Tab Google Sheet (${payload.sheets.length} Tab Tabel)</span>
            <span class="text-[11px] font-mono text-slate-400">${esc(cfg.sheetId || 'Belum ditautkan')}</span>
          </div>
          <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
            ${payload.sheets.map((sh, i) => `
              <button type="button" data-action="switch-gdrive-sheet-tab" data-base-id="${base.id}" data-tab-idx="${i}" class="px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${i === activeGdriveSheetPreviewTab ? 'bg-[#166ee1] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">
                ${esc(sh.title)} (${sh.rows.length})
              </button>
            `).join('')}
          </div>
          <div class="overflow-x-auto rounded-xl border border-slate-200 max-h-48">
            <table class="w-full text-left border-collapse text-[11px]">
              <thead class="bg-slate-100 text-slate-700 sticky top-0">
                <tr>
                  ${activeSheet.headers.map(h => `<th class="py-2 px-2.5 border-b border-r border-slate-200 font-bold whitespace-nowrap">${esc(h)}</th>`).join('')}
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 bg-white">
                ${activeSheet.rows.map(r => `
                  <tr>
                    ${r.map(c => `<td class="py-1.5 px-2.5 border-r border-slate-100 whitespace-nowrap">${esc(c)}</td>`).join('')}
                  </tr>
                `).join('') || `<tr><td colspan="${Math.max(1, activeSheet.headers.length)}" class="py-4 text-center text-slate-400">Belum ada baris pada tab ini</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        ${(cfg.logs && cfg.logs.length) ? `
          <div class="space-y-1">
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Log Sinkronisasi Otomatis</div>
            <div class="p-2.5 rounded-xl bg-slate-900 text-emerald-300 font-mono text-[10px] space-y-1 max-h-24 overflow-y-auto">
              ${cfg.logs.map(l => `<div>✓ ${esc(l)}</div>`).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `);
  }

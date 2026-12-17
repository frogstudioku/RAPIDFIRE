/* Modal tambah/ubah kolom, modal umum, dan modal login. */
'use strict';

  // =======================================================================
  // 12. FIELD MODAL (ADD & EDIT ALL 21 FIELD TYPES + WORK DURATION FORMULA)
  // =======================================================================
  function openFieldModal(existingField = null) {
    const table = getActiveTable();
    const isEdit = Boolean(existingField);
    const curType = existingField ? existingField.type : 'text';
    const curName = existingField ? existingField.name : '';
    const curFormula = existingField?.formula || '{Ticket FA} - {Ticket Accepted}';
    const curBtnLabel = existingField?.buttonLabel || 'Chat Pelanggan';
    const curBtnAction = existingField?.buttonAction || 'whatsapp';

    const grouped = {};
    FIELD_TYPES.forEach(ft => {
      if (!grouped[ft.group]) grouped[ft.group] = [];
      grouped[ft.group].push(ft);
    });

    const typeOptionsHtml = Object.entries(grouped).map(([grp, items]) => `
      <optgroup label="${esc(grp)}">
        ${items.map(it => `<option value="${it.value}" ${it.value === curType ? 'selected' : ''}>${esc(it.label)}</option>`).join('')}
      </optgroup>
    `).join('');

    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 class="text-base font-bold text-slate-950">${isEdit ? 'Edit Kolom' : 'Tambah Kolom Baru'}</h3>
            <p class="text-[11px] text-slate-500">Tabel: ${esc(table.name)} · 21 Tipe Kolom Tersedia</p>
          </div>
          <button type="button" data-action="close-modal" class="text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold mb-1">Nama Kolom</label>
            <input id="field-modal-name" type="text" value="${esc(curName)}" placeholder="Contoh: Work Duration" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1">Tipe Kolom</label>
            <select id="field-modal-type" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
              ${typeOptionsHtml}
            </select>
          </div>
        </div>

        ${roleSelectHtml(existingField, curType, canConfigureBase(getCurrentUserRole(getWorkspaceForBase(getActiveBase()))))}

        <div id="field-extra-select" class="${['select', 'multiselect'].includes(curType) ? '' : 'hidden'}">
          <label class="block text-xs font-semibold mb-1">Options</label>
          <div id="fopt-editor" class="fopt-box"></div>
        </div>

        <div id="field-extra-formula" class="${curType === 'formula' ? '' : 'hidden'} space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <label class="block text-xs font-semibold text-slate-800">Rumus Formula</label>
          <input id="field-modal-formula" type="text" value="${esc(curFormula)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono text-xs">
          <div class="flex flex-wrap items-center gap-1.5 pt-1">
            <span class="text-[10px] text-slate-500">Preset cepat:</span>
            <button type="button" data-action="set-formula-preset" data-formula="{Ticket FA} - {Ticket Accepted}" class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold cursor-pointer">Hari Kerja (Ticket FA - Ticket Accepted)</button>
            <button type="button" data-action="set-formula-preset" data-formula="{Anggaran (Rp)} * 1.11" class="px-2 py-0.5 rounded bg-blue-100 text-[#166ee1] text-[10px] font-semibold cursor-pointer">Anggaran + PPN 11%</button>
            ${table.fields.map(f => `<button type="button" data-action="insert-formula-token" data-token="{${esc(f.name)}}" class="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono cursor-pointer">+ {${esc(f.name)}}</button>`).join('')}
          </div>
        </div>

        <div id="field-extra-button" class="${curType === 'button' ? '' : 'hidden'} grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div>
            <label class="block text-xs font-semibold mb-1">Label Tombol</label>
            <input id="field-modal-btn-label" type="text" value="${esc(curBtnLabel)}" class="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs">
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1">Aksi Klik</label>
            <select id="field-modal-btn-action" class="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs">
              <option value="whatsapp" ${curBtnAction === 'whatsapp' ? 'selected' : ''}>Buka WhatsApp</option>
              <option value="email" ${curBtnAction === 'email' ? 'selected' : ''}>Buka Email</option>
              <option value="toast" ${curBtnAction === 'toast' ? 'selected' : ''}>Notifikasi Status</option>
            </select>
          </div>
        </div>

        <div class="flex items-center justify-between pt-3 border-t border-slate-100">
          ${isEdit && table.fields.length > 1 ? `
            <button type="button" data-action="delete-field" data-field-id="${existingField.id}" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold cursor-pointer">
              Hapus Kolom
            </button>
          ` : '<div></div>'}
          <div class="flex gap-2">
            <button type="button" data-action="close-modal" class="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer">Batal</button>
            <button type="button" data-action="save-field-modal" data-field-id="${existingField ? existingField.id : ''}" class="px-4 py-2 rounded-xl bg-[#166ee1] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer">
              ${isEdit ? 'Simpan Kolom' : 'Tambah Kolom'}
            </button>
          </div>
        </div>
      </div>
    `);
    foptInit(existingField);
  }

  function openAttachmentModal(rec, field) {
    const baseId = getActiveBase().id;
    const files = Array.isArray(rec[field.id]) ? rec[field.id] : [];
    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold">Lampiran: ${esc(field.name)}</h3>
          <button type="button" data-action="close-modal" class="text-slate-400 cursor-pointer">✕</button>
        </div>
        <input id="att-file-input" type="file" multiple class="block w-full text-xs file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-[#166ee1] file:text-white file:font-semibold">
        <div id="att-file-list" class="space-y-1.5 text-xs">
          ${files.map((f, idx) => `
            <div class="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200">
              <span class="truncate font-medium">${esc(f.name)}</span>
              <button type="button" data-action="remove-attachment" data-rec-id="${rec.id}" data-field-id="${field.id}" data-idx="${idx}" class="text-rose-500 text-xs font-bold cursor-pointer">Hapus</button>
            </div>
          `).join('') || '<div class="text-slate-400">Belum ada file terlampir.</div>'}
        </div>
      </div>
    `);
    document.getElementById('att-file-input').addEventListener('change', (e) => {
      const selected = [...e.target.files];
      if (!selected.length) return;
      pushUndo();
      const nextFiles = [...files];
      let done = 0;
      selected.forEach(file => {
        const reader = new FileReader();
        reader.onload = () => {
          nextFiles.push({ name: file.name, type: file.type, size: file.size, dataUrl: reader.result });
          done++;
          if (done === selected.length) {
            rec[field.id] = nextFiles;
            rec._modifiedAt = nowTimestamp();
            saveState();
            syncBaseToGoogleDrive(baseId, `Unggah lampiran di ${field.name}`);
            closeModal();
            renderBaseEditor();
            showToast(`${selected.length} lampiran berhasil ditambahkan`);
          }
        };
        reader.readAsDataURL(file);
      });
    });
  }

  function openLinkRecordModal(rec, field) {
    const base = getActiveBase();
    const otherTables = base.tables.filter(t => t.id !== getActiveTable().id);
    const pool = otherTables.length ? otherTables : base.tables;
    const candidates = [];
    pool.forEach(t => {
      const tf = t.fields.find(f => f.type === 'text') || t.fields[0];
      t.records.forEach(r => candidates.push({ id: r.id, name: `${t.name}: ${r[tf.id] || r.id}` }));
    });
    const currentLinked = Array.isArray(rec[field.id]) ? rec[field.id] : [];
    const linkedIds = new Set(currentLinked.map(x => x.id || x));

    openModal(`
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold">Tautkan Record (${esc(field.name)})</h3>
          <button type="button" data-action="close-modal" class="text-slate-400 cursor-pointer">✕</button>
        </div>
        <div class="space-y-1.5 max-h-60 overflow-y-auto">
          ${candidates.map(c => `
            <label class="flex items-center gap-2 p-2 rounded-lg border border-slate-200 text-xs cursor-pointer">
              <input type="checkbox" value="${esc(c.id)}" data-name="${esc(c.name)}" ${linkedIds.has(c.id) ? 'checked' : ''} class="link-rec-cb accent-[#166ee1]">
              <span>${esc(c.name)}</span>
            </label>
          `).join('')}
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-action="close-modal" class="px-3 py-1.5 rounded-xl border text-xs cursor-pointer">Batal</button>
          <button type="button" id="save-link-btn" class="px-4 py-1.5 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Simpan Tautan</button>
        </div>
      </div>
    `);
    document.getElementById('save-link-btn').addEventListener('click', () => {
      pushUndo();
      const picked = [...document.querySelectorAll('.link-rec-cb:checked')].map(cb => ({ id: cb.value, name: cb.dataset.name }));
      rec[field.id] = picked;
      rec._modifiedAt = nowTimestamp();
      saveState();
      syncBaseToGoogleDrive(base.id, `Tautkan record di ${field.name}`);
      closeModal();
      renderBaseEditor();
    });
  }

  function openBarcodeModal(rec, field) {
    const baseId = getActiveBase().id;
    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold">Barcode / Scan Kamera (${esc(field.name)})</h3>
          <button type="button" data-action="close-modal" class="text-slate-400 cursor-pointer">✕</button>
        </div>
        <div class="flex gap-2">
          <input id="barcode-manual-input" type="text" value="${esc(rec[field.id] || '')}" placeholder="Masukkan atau scan kode barcode..." class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono">
          <button type="button" id="start-barcode-cam-btn" class="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer">Kamera</button>
        </div>
        <video id="barcode-video-preview" class="hidden w-full h-44 rounded-xl bg-black object-cover" autoplay playsinline></video>
        <div class="flex justify-end gap-2">
          <button type="button" data-action="close-modal" class="px-3 py-1.5 rounded-xl border text-xs cursor-pointer">Batal</button>
          <button type="button" id="save-barcode-btn" class="px-4 py-1.5 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Simpan Kode</button>
        </div>
      </div>
    `);

    document.getElementById('start-barcode-cam-btn').addEventListener('click', async () => {
      const video = document.getElementById('barcode-video-preview');
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          return showToast('Kamera tidak tersedia di browser ini, silakan ketik kode barcode.');
        }
        activeBarcodeStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        video.srcObject = activeBarcodeStream;
        video.classList.remove('hidden');
        showToast('Kamera aktif — arahkan ke barcode');
      } catch {
        showToast('Izin kamera ditolak atau tidak tersedia');
      }
    });

    document.getElementById('save-barcode-btn').addEventListener('click', () => {
      pushUndo();
      rec[field.id] = document.getElementById('barcode-manual-input').value.trim();
      rec._modifiedAt = nowTimestamp();
      saveState();
      syncBaseToGoogleDrive(baseId, `Update barcode di ${field.name}`);
      closeModal();
      renderBaseEditor();
    });
  }

  function openTableMenu(tableId, anchorEl) {
    // Ukur posisi tombol SEBELUM render ulang; setelah render tombol lama sudah terlepas dari halaman.
    const rect = anchorEl.getBoundingClientRect();
    if (state.activeTableId !== tableId) {
      state.activeTableId = tableId;
      saveState();
      renderBaseEditor();
    }
    const menu = document.getElementById('table-context-menu');
    document.querySelectorAll('.dropdown-panel').forEach(p => { if (p !== menu) p.classList.add('hidden'); });
    menu.classList.remove('hidden');
    const w = menu.offsetWidth || 240, h = menu.offsetHeight || 260;
    menu.style.top = `${Math.max(8, Math.min(window.innerHeight - h - 8, rect.bottom + 4))}px`;
    menu.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, rect.left))}px`;
  }

  function openModal(html) {
    const mc = document.getElementById('modal-content');
    mc.className = 'bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto custom-scroll';
    mc.innerHTML = html;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    if (activeBarcodeStream) {
      activeBarcodeStream.getTracks().forEach(t => t.stop());
      activeBarcodeStream = null;
    }
    pendingDeleteBaseId = null;
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  function openAuthModal(mode = 'signin') {
    const signup = mode === 'signup';
    const eye = id => `<button type="button" data-action="toggle-password" data-target="${id}" class="auth-eye" aria-label="Show or hide password" title="Show or hide password"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button>`;
    openModal(`
      <div class="auth-card">
        <button type="button" data-action="close-modal" class="auth-close" aria-label="Close">✕</button>
        <form id="firetable-auth-form" class="auth-left" onsubmit="return false;" data-mode="${mode}">
          <img src="img/icon-black.svg" alt="Firetable" class="auth-icon" draggable="false">
          <h2 class="auth-title">${signup ? 'Create Account' : 'Login'}</h2>
          <p class="auth-sub">${signup ? 'Get started with Firetable today.' : 'Get started building beautiful workflows today.'}</p>
          ${signup ? `<label class="auth-label" for="auth-name-input">Full Name</label>
          <input id="auth-name-input" class="auth-input" type="text" autocomplete="name" required minlength="2" placeholder="John Doe">` : ''}
          <label class="auth-label" for="auth-email-input">Email</label>
          <input id="auth-email-input" class="auth-input" type="email" autocomplete="email" required placeholder="you@company.com">
          <label class="auth-label" for="auth-password-input">Password</label>
          <div class="auth-field">
            <input id="auth-password-input" class="auth-input" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" required minlength="${signup ? 8 : 6}" placeholder="${signup ? 'Create a password' : 'At least 8 characters'}">
            ${signup ? eye('auth-password-input') : ''}
          </div>
          ${signup ? `<label class="auth-label" for="auth-confirm-input">Confirm Password</label>
          <div class="auth-field">
            <input id="auth-confirm-input" class="auth-input" type="password" autocomplete="new-password" required minlength="8" placeholder="Confirm your password">
            ${eye('auth-confirm-input')}
          </div>` : `<div class="auth-forgot"><button type="button" data-action="forgot-password">Forgot Password?</button></div>`}
          <button type="button" data-action="confirm-auth" data-mode="${mode}" class="auth-submit ${signup ? 'auth-submit-orange' : 'auth-submit-dark'}">${signup ? 'Create Account' : 'Login'}</button>
          ${signup ? `<div class="auth-or"><span>or</span></div>
          <p class="auth-switch">Already have an account? <button type="button" data-action="switch-auth-mode" data-mode="signin">Login</button></p>`
          : `<p class="auth-switch auth-switch-login">Don't have an account? <button type="button" data-action="switch-auth-mode" data-mode="signup">Register</button></p>`}
        </form>
        <div class="auth-right">
          <img src="img/icon.svg" alt="" class="auth-flame" draggable="false" aria-hidden="true">
          ${signup
            ? `<h2 class="auth-welcome">Start Building <span>Something Great</span></h2>
          <p class="auth-welcome-sub">Create your Firetable account and turn the way your team works into a more connected experience.</p>`
            : `<h2 class="auth-welcome">Welcome Back to <span>Firetable</span></h2>
          <p class="auth-welcome-sub">Your teams, projects, and connected workflows are just one sign-in away.</p>`}
        </div>
      </div>
    `);
    const mc = document.getElementById('modal-content');
    mc.className = 'auth-modal-shell';
    document.getElementById("auth-email-input")?.focus();
  }
  async function logoutToLanding() {
    try {
      if (cloudSaveTimer) { clearTimeout(cloudSaveTimer); cloudSaveTimer = null; }
      try { await flushCloudSync(); } catch {}
      resetSharedState();
      if (firebaseAuth?.currentUser) await firebaseAuth.signOut();
    } catch (error) {
      console.error("Firebase sign-out failed:", error);
      showToast("Gagal keluar: " + (error.message || "kesalahan autentikasi"));
      return;
    }
    state.isAuthenticated = false;
    syncLandingAuthUI();
    switchScreen('screen-landing');
    showToast('Anda telah keluar dari sesi Workspace');
  }

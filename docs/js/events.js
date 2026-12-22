/* Event delegation pusat dan pintasan keyboard. */
'use strict';

  // =======================================================================
  // 13. CENTRALIZED EVENT DELEGATION & KEYBOARD SHORTCUTS
  // =======================================================================
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    // Dropdown/menu: tutup saat klik di luar dan setelah memilih salah satu item.
    const opener = e.target.closest('[data-action="toggle-dropdown"], [data-action="open-table-menu"]');
    if (!opener) {
      document.querySelectorAll('.dropdown-panel').forEach(p => {
        if (!p.classList.contains('hidden') && (!p.contains(e.target) || target)) p.classList.add('hidden');
      });
    }
    if (!target) {
      if (!e.target.closest('.mega-menu-panel')) {
        document.querySelectorAll('.mega-menu-panel').forEach(p => p.classList.add('hidden'));
      }
      if (!e.target.closest('.dropdown-panel') && !e.target.closest('[data-action="toggle-dropdown"]')) {
        document.querySelectorAll('.dropdown-panel').forEach(p => p.classList.add('hidden'));
      }
      return;
    }

    const action = target.dataset.action;
    if (action === 'backdrop-close') {
      if (e.target.id === 'modal-backdrop') closeModal();
      return;
    }
    if (action === 'close-modal') return closeModal();

    if (action === 'toggle-mega') {
      const menuId = target.dataset.menu;
      document.querySelectorAll('.mega-menu-panel').forEach(p => {
        if (p.id === menuId) p.classList.toggle('hidden');
        else p.classList.add('hidden');
      });
      return;
    }

    if (action === 'toggle-dropdown') {
      const tId = target.dataset.target;
      document.querySelectorAll('.dropdown-panel').forEach(p => {
        if (p.id === tId) p.classList.toggle('hidden');
        else p.classList.add('hidden');
      });
      return;
    }

    if (action === 'go-landing') return switchScreen('screen-landing');
    if (action === 'open-footer-page') {
      e.preventDefault();
      return openFooterSubpage(target.dataset.slug);
    }
    if (action === 'run-subpage-cta') return runSubpageCta();
    if (action === 'enter-workspace') return enterWorkspace();
    if (action === 'open-auth-modal') return openAuthModal(target.dataset.mode || 'signin');

    if (action === 'confirm-auth') {
      return handleFirebaseAuth(target.dataset.mode || 'signin');
    }
    if (action === 'switch-auth-mode') {
      return openAuthModal(target.dataset.mode || 'signin');
    }
    if (action === 'toggle-password') {
      const input = document.getElementById(target.dataset.target);
      if (input) input.type = input.type === 'password' ? 'text' : 'password';
      return;
    }
    if (action === 'forgot-password') return handleForgotPassword();
    if (action === 'verify-resend') return resendVerificationEmail();
    if (action === 'verify-check') return checkEmailVerified();
    if (action === 'verify-signout') return signOutUnverified();

    if (action === 'logout') return logoutToLanding();

    if (action === 'hero-tab') {
      heroTab = target.dataset.tab;
      renderHeroShowcase();
      return;
    }

    if (action === 'run-landing-agent') {
      const totalRecs = state.bases.reduce((s, b) => s + b.tables.reduce((x, t) => x + t.records.length, 0), 0);
      document.getElementById('landing-agent-status').innerHTML =
        `✓ Agen AI selesai memindai <strong>${state.bases.length} Base</strong> dan <strong>${totalRecs} baris data</strong>. Semua jadwal &amp; anggaran siap dipantau.`;
      showToast('Simulasi Agen AI selesai dijalankan');
      return;
    }

    if (action === 'generate-omni-base') {
      if (!firebaseAuth?.currentUser || !state.isAuthenticated) {
        openAuthModal('signin');
        return;
      }
      const prompt = (document.getElementById('landing-omni-prompt')?.value || '').trim() || 'AI Generated Campaign Base';
      state.isAuthenticated = true;
      saveState();
      syncLandingAuthUI();
      createBaseInstance(prompt, state.workspaces[0].id, '#166ee1', 'blank', 'sparkles');
      return;
    }

    if (action === 'open-analytics') return openAnalyticsScreen('ALL', 'ALL');
    if (action === 'open-analytics-from-base') {
      const b = getActiveBase();
      return openAnalyticsScreen(b.workspaceId, b.id, getActiveTable() && getActiveTable().id);
    }

    if (action === 'set-home-filter') {
      state.activeWorkspaceFilter = 'ALL';
      state.homeFilter = target.dataset.filter;
      saveState();
      renderHomeDashboard();
      return;
    }

    if (action === 'filter-workspace') {
      state.activeWorkspaceFilter = target.dataset.wsId;
      state.homeFilter = 'all';
      saveState();
      renderHomeDashboard();
      return;
    }

    if (action === 'open-create-workspace') return openCreateWorkspaceModal();
    if (action === 'confirm-create-workspace') {
      const name = (document.getElementById('new-ws-name')?.value || '').trim();
      if (!name) return showToast('Nama Workspace tidak boleh kosong');
      state.workspaces.push({
        id: 'ws-' + String(firebaseAuth?.currentUser?.uid || 'x').slice(0, 10) + '-' + Date.now(),
        name,
        ownerEmail: String(state.user.email || '').toLowerCase(),
        members: []
      });
      saveState();
      closeModal();
      renderHomeDashboard();
      showToast(`Workspace "${name}" dibuat`);
      return;
    }

    // Workspace Invite & Role Selection
    if (action === 'open-teams') return openTeamsModal();
    if (action === 'open-chat') { chatAskPermission(); return openChat(); }
    if (action === 'open-profile') return openProfileModal();
    if (action === 'save-profile') return saveProfile();
    if (action === 'profile-photo-pick') return document.getElementById('profile-photo-input')?.click();
    if (action === 'profile-photo-remove') { profilePhotoDraft = ''; return setProfilePreview(''); }
    if (action === 'open-workspace-invite') {
      return openWorkspaceInviteModal(target.dataset.wsId || null);
    }

    if (action === 'select-invite-role') {
      const roleVal = target.dataset.role;
      const hid = document.getElementById('invite-selected-role');
      if (hid) hid.value = roleVal;
      document.querySelectorAll('.invite-role-card').forEach(card => {
        const isSel = card.dataset.role === roleVal;
        card.className = isSel
          ? 'invite-role-card w-full text-left p-3 rounded-xl border transition flex items-start justify-between gap-3 cursor-pointer border-slate-900 bg-slate-900 text-white shadow-xs'
          : 'invite-role-card w-full text-left p-3 rounded-xl border transition flex items-start justify-between gap-3 cursor-pointer border-slate-200 bg-white text-slate-900 hover:bg-slate-50';
        const chk = card.querySelector('.role-check-mark');
        if (chk) chk.className = `role-check-mark text-sm font-bold ${isSel ? 'opacity-100' : 'opacity-0'}`;
      });
      return;
    }

    if (action === 'confirm-invite-member') {
      return inviteMember(
        document.getElementById('invite-ws-select')?.value,
        document.getElementById('invite-user-email')?.value,
        document.getElementById('invite-selected-role')?.value || 'Editor'
      );
    }

    if (action === 'invite-email') return openInviteEmailModal(target.dataset.wsId, target.dataset.email);
    if (action === 'copy-invite-text') return copyInviteText();
    if (action === 'send-auto-invite') return sendAutoAndShow(target.dataset.wsId, target.dataset.email);
    if (action === 'back-to-invite') return openWorkspaceInviteModal(target.dataset.wsId);
    if (action === 'open-pending-invites') return openPendingInvitesModal();
    if (action === 'accept-invite') return acceptInvite(target.dataset.wsId);
    if (action === 'decline-invite') return declineInvite(target.dataset.wsId);

    if (action === 'remove-member') {
      const ws = state.workspaces.find(w => w.id === target.dataset.wsId);
      if (!ws || !canConfigureBase(getCurrentUserRole(ws))) return;
      ws.members = (ws.members || []).filter(m => lc(m.email) !== lc(target.dataset.email));
      saveState();
      openWorkspaceInviteModal(ws.id);
      showToast('Akses anggota dihapus');
      return;
    }

    if (action === 'switch-sim-user') {
      return showToast('Pergantian pengguna demo dinonaktifkan. Gunakan akun Firebase masing-masing.');
      /*
      const targetEmail = target.dataset.email;
      const customName = target.dataset.name;
      const prefix = targetEmail.split('@')[0].replace(/[._-]+/g, ' ');
      const niceName = customName || prefix.replace(/\b\w/g, c => c.toUpperCase());
      const initials = niceName.split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'US';
      state.user = { name: niceName, email: targetEmail, initials };
      saveState();
      syncLandingAuthUI();
      closeModal();
      showToast(`Beralih sesi ke ${niceName} (${targetEmail})`);
      if (!document.getElementById('screen-base').classList.contains('hidden')) {
        renderBaseEditor();
      } else {
        renderHomeDashboard();
      }
      return;
    }

      */
    }

    // Create Base & Appearance Picker (50 colors & 50 icons)
    if (action === 'open-create-base') return openCreateBaseModal();

    if (action === 'pick-base-color') {
      const hex = target.dataset.hex;
      const hid = document.getElementById('picker-selected-color');
      const lbl = document.getElementById('picker-color-label');
      const prev = document.getElementById('picker-preview-badge');
      if (hid) hid.value = hex;
      if (lbl) lbl.textContent = hex;
      if (prev) prev.style.backgroundColor = hex;
      document.querySelectorAll('[data-action="pick-base-color"]').forEach(btn => {
        btn.classList.toggle('ring-2', btn.dataset.hex === hex);
        btn.classList.toggle('ring-offset-2', btn.dataset.hex === hex);
        btn.classList.toggle('ring-slate-950', btn.dataset.hex === hex);
        btn.classList.toggle('scale-110', btn.dataset.hex === hex);
      });
      return;
    }

    if (action === 'pick-base-icon') {
      const iconId = target.dataset.iconId;
      const iconName = target.dataset.iconName;
      const hid = document.getElementById('picker-selected-icon');
      const lbl = document.getElementById('picker-icon-label');
      const prev = document.getElementById('picker-preview-badge');
      const nameInp = document.getElementById('new-base-name') || document.getElementById('edit-base-name-inp');
      if (hid) hid.value = iconId;
      if (lbl) lbl.textContent = iconName;
      if (prev) {
        prev.innerHTML = renderBaseIconGraphic({ name: nameInp?.value || 'BASE', icon: iconId }, 'w-5 h-5');
      }
      document.querySelectorAll('[data-action="pick-base-icon"]').forEach(btn => {
        const match = btn.dataset.iconId === iconId;
        btn.className = match
          ? 'h-8 rounded-lg border flex items-center justify-center text-xs font-bold cursor-pointer transition border-[#166ee1] bg-blue-50 text-[#166ee1] ring-1 ring-[#166ee1]'
          : 'h-8 rounded-lg border flex items-center justify-center text-xs font-bold cursor-pointer transition border-slate-200 text-slate-700 hover:bg-slate-50';
      });
      return;
    }

    if (action === 'confirm-create-base') {
      const name = (document.getElementById('new-base-name')?.value || '').trim() || 'Untitled Base';
      const wsId = document.getElementById('new-base-ws')?.value || state.workspaces[0].id;
      const color = document.getElementById('picker-selected-color')?.value || '#166ee1';
      const icon = document.getElementById('picker-selected-icon')?.value || 'initials';
      const tplId = document.getElementById('new-base-template')?.value || 'blank';
      closeModal();
      createBaseInstance(name, wsId, color, tplId, icon);
      return;
    }

    if (action === 'use-template') {
      const tplId = target.dataset.tplId;
      const tplName = target.dataset.tplName || 'Template Base';
      const tplColor = target.dataset.tplColor || '#166ee1';
      const tplIcon = target.dataset.tplIcon || 'initials';
      openCreateBaseModal(tplName, tplColor, tplId, tplIcon);
      return;
    }

    // Customize Base & Creator-Only Delete with Confirmation Popup
    if (action === 'open-rename-workspace') {
      const ws = state.workspaces.find(w => w.id === (target.dataset.wsId || state.activeWorkspaceFilter));
      if (!ws) return;
      if (!canRenameBase(getCurrentUserRole(ws))) return showToast('Hanya role Creator yang dapat mengubah nama Workspace');
      openModal(`
        <div class="space-y-3">
          <h3 class="text-sm font-bold">Rename Workspace</h3>
          <input id="rename-ws-inp" data-ws-id="${ws.id}" type="text" maxlength="80" value="${esc(ws.name)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
          <div class="flex justify-end gap-2">
            <button type="button" data-action="close-modal" class="px-4 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer">Batal</button>
            <button type="button" data-action="confirm-rename-workspace" class="px-4 py-1.5 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Simpan</button>
          </div>
        </div>`);
      setTimeout(() => { const i = document.getElementById('rename-ws-inp'); i?.focus(); i?.select(); }, 30);
      return;
    }
    if (action === 'confirm-rename-workspace') {
      const inp = document.getElementById('rename-ws-inp');
      const ws = state.workspaces.find(w => w.id === inp?.dataset.wsId);
      const val = (inp?.value || '').trim().replace(/\s+/g, ' ');
      if (!ws || !canRenameBase(getCurrentUserRole(ws))) return showToast('Hanya role Creator yang dapat mengubah nama Workspace');
      if (!val) return showToast('Nama workspace tidak boleh kosong');
      ws.name = val.slice(0, 80);
      saveState();
      closeModal();
      renderHomeDashboard();
      showToast('Nama workspace diperbarui');
      return;
    }

    if (action === 'open-customize-base') {
      return openCustomizeBaseModal(target.dataset.baseId || getActiveBase().id);
    }

    if (action === 'save-customize-base') {
      const base = state.bases.find(b => b.id === target.dataset.baseId);
      const roleNow = base ? getCurrentUserRole(getWorkspaceForBase(base)) : '';
      if (!base || !canCustomizeBase(roleNow)) {
        return showToast('Hanya role Creator dan Editor yang dapat mengubah ikon & warna Base');
      }
      // Hanya Creator yang boleh mengganti nama; Editor hanya ikon & warna.
      const nextName = canRenameBase(roleNow) ? ((document.getElementById('edit-base-name-inp')?.value || '').trim() || base.name) : base.name;
      const nextColor = document.getElementById('picker-selected-color')?.value || base.color;
      const nextIcon = document.getElementById('picker-selected-icon')?.value || base.icon || 'initials';
      base.name = nextName;
      base.color = resolveBaseHex(nextColor);
      base.icon = nextIcon;
      if (canRenameBase(roleNow)) ensureBaseBackupConfig(base).sheetName = `[Firetable Backup] ${base.name}`;
      saveState();
      syncBaseToGoogleDrive(base.id, 'Perbarui nama/ikon/warna Base');
      closeModal();
      showToast(canRenameBase(roleNow) ? 'Pengaturan ikon, warna & nama Base disimpan' : 'Ikon & warna Base disimpan');
      if (!document.getElementById('screen-base').classList.contains('hidden')) {
        renderBaseEditor();
      } else {
        renderHomeDashboard();
      }
      return;
    }

    if (action === 'prompt-delete-base') {
      return openDeleteBaseConfirmModal(target.dataset.baseId);
    }

    if (action === 'confirm-delete-base') {
      const targetId = target.dataset.baseId || pendingDeleteBaseId;
      const base = state.bases.find(b => b.id === targetId);
      if (!base) return closeModal();
      if (!canConfigureBase(getCurrentUserRole(getWorkspaceForBase(base)))) {
        return showToast('Akses ditolak: Hanya role Creator yang dapat menghapus Base');
      }
      state.bases = state.bases.filter(b => b.id !== targetId);
      if (!state.bases.length) {
        const nb = JSON.parse(JSON.stringify(DEFAULT_DATA.bases[0]));
        // Basis contoh tidak boleh membawa status backup Google Drive palsu.
        nb.googleDriveBackup = { enabled: false, email: '', sheetName: '', sheetId: '', lastSyncedAt: '', syncCount: 0, logs: [] };
        state.bases.push(nb);
      }
      if (state.activeBaseId === targetId) {
        state.activeBaseId = state.bases[0].id;
        state.activeTableId = state.bases[0].tables[0].id;
      }
      saveState();
      closeModal();
      showToast(`Base "${base.name}" telah dihapus`);
      switchScreen('screen-home');
      renderHomeDashboard();
      return;
    }

    if (action === 'open-base') return openBase(target.dataset.baseId);
    if (action === 'toggle-star-base') {
      const b = state.bases.find(x => x.id === target.dataset.baseId);
      if (b) { b.starred = !b.starred; saveState(); renderHomeDashboard(); }
      return;
    }

    // Google Drive Backup (hanya Creator)
    if (action === 'open-gdrive-backup') {
      const gb = state.bases.find(x => x.id === (target.dataset.baseId || state.activeBaseId)) || getActiveBase();
      if (!gb || !gdIsCreator(gb)) return showToast('Only the Creator can manage Google Drive backup');
      activeGdriveSheetPreviewTab = 0;
      return openGoogleDriveModal(gb.id);
    }

    if (action === 'card-toggle-gdrive') {
      e.stopPropagation();
      const b = state.bases.find(x => x.id === target.dataset.baseId);
      if (!b) return;
      if (!gdIsCreator(b)) { target.checked = false; return showToast('Only the Creator can manage Google Drive backup'); }
      if (target.checked && !gdConnected()) {
        target.checked = false;
        activeGdriveSheetPreviewTab = 0;
        openGoogleDriveModal(b.id);
        showToast('Connect your Google account first to turn on backup');
        return;
      }
      ensureBaseBackupConfig(b).enabled = target.checked;
      saveState();
      if (target.checked) gdBackupNowClicked(b.id, false); else showToast('Google Drive backup turned off for this Base');
      renderHomeDashboard();
      return;
    }

    if (action === 'gdrive-connect') {
      const b = state.bases.find(x => x.id === target.dataset.baseId);
      if (!b || !gdIsCreator(b)) return showToast('Only the Creator can connect Google Drive');
      gdConnect().then(() => { showToast('Google account connected'); openGoogleDriveModal(b.id); if (ensureBaseBackupConfig(b).enabled) gdBackupNowClicked(b.id, false); })
        .catch(err => showToast(gdErrText(err)));
      return;
    }

    if (action === 'gdrive-disconnect') {
      gdDisconnect();
      showToast('Google account disconnected');
      return openGoogleDriveModal(target.dataset.baseId);
    }

    if (action === 'gdrive-toggle') {
      const b = state.bases.find(x => x.id === target.dataset.baseId);
      if (!b || !gdIsCreator(b)) { target.checked = false; return showToast('Only the Creator can manage Google Drive backup'); }
      if (target.checked && !gdConnected()) {
        target.checked = false;
        return showToast('Connect your Google account first to turn on backup');
      }
      ensureBaseBackupConfig(b).enabled = target.checked;
      saveState();
      if (target.checked) gdBackupNowClicked(b.id, false);
      else { showToast('Google Drive backup turned off for this Base'); openGoogleDriveModal(b.id); }
      if (!document.getElementById('screen-home').classList.contains('hidden')) renderHomeDashboard();
      return;
    }

    if (action === 'gdrive-backup-now') {
      gdBackupNowClicked(target.dataset.baseId, true);
      return;
    }

    if (action === 'switch-gdrive-sheet-tab') {
      activeGdriveSheetPreviewTab = Number(target.dataset.tabIdx) || 0;
      return openGoogleDriveModal(target.dataset.baseId);
    }

    if (action === 'download-gsheet') {
      return downloadGoogleSheetWorkbook(target.dataset.baseId);
    }

    // Base Editor Controls
    if (action === 'toggle-base-theme') {
      state.darkMode = !state.darkMode;
      saveState();
      applyBaseTheme();
      renderBaseEditor();
      return;
    }

    if (action === 'toggle-row-color') {
      state.rowColorMode = !state.rowColorMode;
      saveState();
      renderBaseEditor();
      return;
    }

    if (action === 'set-base-view') {
      state.activeViewType = target.dataset.view;
      saveState();
      renderBaseEditor();
      return;
    }

    if (action === 'select-table') {
      state.activeTableId = target.dataset.tableId;
      saveState();
      renderBaseEditor();
      return;
    }

    if (action === 'open-table-menu') {
      e.stopPropagation();
      return openTableMenu(target.dataset.tableId, target);
    }

    if (action === 'add-table') {
      const base = getActiveBase();
      if (!canConfigureBase(getCurrentUserRole(getWorkspaceForBase(base)))) {
        return showToast('Hanya role Creator yang dapat menambah tabel');
      }
      pushUndo();
      const idx = base.tables.length + 1;
      const newTbl = {
        id: 'tbl-' + Date.now(),
        name: `Table ${idx}`,
        hidden: false,
        fields: [
          { id: 'f_title', name: 'Name', type: 'text', width: 220 },
          { id: 'f_status', name: 'Status', type: 'select', width: 135, options: [
            { label: 'To do', bg: 'bg-slate-200 text-slate-800' },
            { label: 'In progress', bg: 'bg-amber-200 text-amber-900' },
            { label: 'Done', bg: 'bg-emerald-200 text-emerald-900' }
          ]},
          { id: 'f_budget', name: 'Anggaran (Rp)', type: 'currency', width: 145 }
        ],
        records: [
          { id: 'r-' + Date.now(), _createdAt: nowTimestamp(), f_title: `Item ${idx}.1`, f_status: 'To do', f_budget: 1500000, _comments: [] }
        ]
      };
      base.tables.push(newTbl);
      state.activeTableId = newTbl.id;
      saveState();
      syncBaseToGoogleDrive(base.id, `Tambah tabel baru "${newTbl.name}"`);
      renderBaseEditor();
      showToast(`Tabel "${newTbl.name}" ditambahkan`);
      return;
    }

    if (action === 'open-rename-table') {
      document.getElementById('table-context-menu').classList.add('hidden');
      const tbl = getActiveTable();
      openModal(`
        <div class="space-y-4">
          <h3 class="text-sm font-bold">Rename Table</h3>
          <input id="rename-table-inp" type="text" value="${esc(tbl.name)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
          <div class="flex justify-end gap-2">
            <button type="button" data-action="close-modal" class="px-3 py-1.5 rounded-xl border text-xs cursor-pointer">Batal</button>
            <button type="button" data-action="confirm-rename-table" class="px-4 py-1.5 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Simpan</button>
          </div>
        </div>
      `);
      return;
    }

    if (action === 'confirm-rename-table') {
      const base = getActiveBase();
      const tbl = getActiveTable();
      const val = (document.getElementById('rename-table-inp')?.value || '').trim();
      if (val) {
        pushUndo();
        tbl.name = val;
        saveState();
        syncBaseToGoogleDrive(base.id, `Ubah nama tabel menjadi "${val}"`);
        renderBaseEditor();
      }
      closeModal();
      return;
    }

    if (action === 'toggle-hide-table') {
      document.getElementById('table-context-menu').classList.add('hidden');
      const base = getActiveBase();
      const tbl = getActiveTable();
      if (base.tables.filter(t => !t.hidden).length <= 1 && !tbl.hidden) {
        return showToast('Minimal harus ada 1 tabel yang tampil');
      }
      tbl.hidden = !tbl.hidden;
      const nextVis = base.tables.find(t => !t.hidden);
      if (nextVis) state.activeTableId = nextVis.id;
      saveState();
      syncBaseToGoogleDrive(base.id, `Perbarui visibilitas tabel "${tbl.name}"`);
      renderBaseEditor();
      return;
    }

    if (action === 'open-duplicate-table') {
      document.getElementById('table-context-menu').classList.add('hidden');
      const tbl = getActiveTable();
      openModal(`
        <div class="space-y-4">
          <h3 class="text-sm font-bold">Duplicate Table: ${esc(tbl.name)}</h3>
          <label class="flex items-center gap-2 text-xs cursor-pointer">
            <input id="dup-include-records" type="checkbox" checked class="accent-[#166ee1]">
            <span>Sertakan seluruh baris data (records)</span>
          </label>
          <div class="flex justify-end gap-2">
            <button type="button" data-action="close-modal" class="px-3 py-1.5 rounded-xl border text-xs cursor-pointer">Batal</button>
            <button type="button" data-action="confirm-duplicate-table" class="px-4 py-1.5 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Duplicate</button>
          </div>
        </div>
      `);
      return;
    }

    if (action === 'confirm-duplicate-table') {
      const base = getActiveBase();
      const tbl = getActiveTable();
      const withRecords = Boolean(document.getElementById('dup-include-records')?.checked);
      pushUndo();
      const copyTbl = JSON.parse(JSON.stringify(tbl));
      copyTbl.id = 'tbl-' + Date.now();
      copyTbl.name = `${tbl.name} (Copy)`;
      copyTbl.hidden = false;
      if (!withRecords) copyTbl.records = [];
      base.tables.push(copyTbl);
      state.activeTableId = copyTbl.id;
      saveState();
      syncBaseToGoogleDrive(base.id, `Duplikasi tabel "${tbl.name}" → "${copyTbl.name}"`);
      closeModal();
      renderBaseEditor();
      showToast(`Tabel "${copyTbl.name}" berhasil diduplikasi`);
      return;
    }

    if (action === 'clear-table-data') {
      document.getElementById('table-context-menu').classList.add('hidden');
      const base = getActiveBase();
      const tbl = getActiveTable();
      pushUndo();
      tbl.records = [];
      saveState();
      syncBaseToGoogleDrive(base.id, `Bersihkan data tabel "${tbl.name}"`);
      renderBaseEditor();
      showToast('Data tabel dikosongkan');
      return;
    }

    if (action === 'delete-table') {
      document.getElementById('table-context-menu').classList.add('hidden');
      const base = getActiveBase();
      if (base.tables.length <= 1) return showToast('Tidak bisa menghapus tabel terakhir di Base');
      pushUndo();
      const deleted = getActiveTable();
      base.tables = base.tables.filter(t => t.id !== deleted.id);
      state.activeTableId = base.tables[0].id;
      saveState();
      syncBaseToGoogleDrive(base.id, `Hapus tabel "${deleted.name}"`);
      renderBaseEditor();
      showToast(`Tabel "${deleted.name}" dihapus`);
      return;
    }

    if (action === 'open-csv-import') {
      document.getElementById('table-context-menu').classList.add('hidden');
      openModal(`
        <div class="space-y-3">
          <h3 class="text-sm font-bold">Import Data CSV</h3>
          <textarea id="csv-raw-textarea" rows="5" placeholder="Judul Kampanye,Status,Anggaran&#10;Promo Lebaran 2026,To do,5000000" class="w-full p-3 rounded-xl border border-slate-300 text-xs font-mono"></textarea>
          <div class="flex justify-end gap-2">
            <button type="button" data-action="close-modal" class="px-3 py-1.5 rounded-xl border text-xs cursor-pointer">Batal</button>
            <button type="button" data-action="confirm-csv-import" class="px-4 py-1.5 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Import Baris</button>
          </div>
        </div>
      `);
      return;
    }

    if (action === 'confirm-csv-import') {
      const raw = (document.getElementById('csv-raw-textarea')?.value || '').trim();
      if (!raw) return closeModal();
      const base = getActiveBase();
      const tbl = getActiveTable();
      const lines = raw.split(/\r?\n/).filter(Boolean);
      const firstTextField = tbl.fields.find(f => f.type === 'text') || tbl.fields[0];
      const currField = tbl.fields.find(f => f.type === 'currency');
      pushUndo();
      lines.forEach((line, i) => {
        const cols = line.split(',').map(s => s.trim());
        if (i === 0 && /judul|campaign|name/i.test(cols[0] || '')) return;
        const rec = { id: 'rcsv-' + Date.now() + '-' + i, _createdAt: nowTimestamp(), _comments: [] };
        rec[firstTextField.id] = cols[0] || `Imported Row ${i + 1}`;
        if (cols[1] && tbl.fields.some(f => f.id === 'f_status')) rec.f_status = cols[1];
        if (currField && cols[2]) rec[currField.id] = Number(String(cols[2]).replace(/[^0-9.-]/g, '')) || 0;
        if (typeof applyAutoNumbers === 'function') applyAutoNumbers(tbl, rec); tbl.records.push(rec);
      });
      saveState();
      syncBaseToGoogleDrive(base.id, `Impor CSV ke tabel "${tbl.name}"`);
      closeModal();
      renderBaseEditor();
      showToast('Data CSV berhasil diimpor');
      return;
    }

    // Add / Edit Column (21 Field Types)
    if (action === 'open-add-field') {
      if (!canConfigureBase(getCurrentUserRole(getWorkspaceForBase(getActiveBase())))) {
        return showToast('Hanya role Creator yang dapat menambah kolom');
      }
      return openFieldModal(null);
    }

    if (action === 'edit-field') {
      e.stopPropagation();
      const tbl = getActiveTable();
      const fld = tbl.fields.find(f => f.id === target.dataset.fieldId);
      if (fld) openFieldModal(fld);
      return;
    }

    if (action === 'set-formula-preset') {
      const fInp = document.getElementById('field-modal-formula');
      if (fInp) fInp.value = target.dataset.formula;
      return;
    }

    if (action === 'insert-formula-token') {
      const fInp = document.getElementById('field-modal-formula');
      if (fInp) fInp.value = `${fInp.value} ${target.dataset.token}`.trim();
      return;
    }

    if (action === 'save-field-modal') {
      const base = getActiveBase();
      const tbl = getActiveTable();
      const fId = target.dataset.fieldId;
      const name = (document.getElementById('field-modal-name')?.value || '').trim() || 'Kolom Baru';
      const type = document.getElementById('field-modal-type')?.value || 'text';
      const collected = foptCollect();
      const formula = (document.getElementById('field-modal-formula')?.value || '').trim();
      const btnLabel = (document.getElementById('field-modal-btn-label')?.value || '').trim() || 'Aksi';
      const btnAction = document.getElementById('field-modal-btn-action')?.value || 'whatsapp';
      const canRole = canConfigureBase(getCurrentUserRole(getWorkspaceForBase(base)));
      const roleVal = document.getElementById('field-modal-role')?.value || '';

      pushUndo();
      const optionsObj = collected.options;

      if (fId) {
        const existing = tbl.fields.find(f => f.id === fId);
        if (existing) {
          existing.name = name;
          existing.type = type;
          if (['select', 'multiselect'].includes(type) && optionsObj.length) {
            existing.options = optionsObj;
            existing.colorCode = collected.colorCode;
            // Ganti nama opsi -> nilai di semua baris ikut berubah.
            collected.renames.forEach(([from, to]) => tbl.records.forEach(r => {
              if (Array.isArray(r[existing.id])) r[existing.id] = r[existing.id].map(x => x === from ? to : x);
              else if (r[existing.id] === from) r[existing.id] = to;
            }));
          }
          if (type === 'formula') existing.formula = formula || '{Ticket FA} - {Ticket Accepted}';
          if (type === 'button') { existing.buttonLabel = btnLabel; existing.buttonAction = btnAction; }
          if (canRole) stampFieldRole(existing, roleVal);
          else if (!existing.roleManual) stampFieldRole(existing, '');
        }
      } else {
        const newField = {
          id: 'f_' + Date.now(),
          name,
          type,
          width: type === 'longtext' ? 220 : 155
        };
        if (['select', 'multiselect'].includes(type)) {
          newField.options = optionsObj.length ? optionsObj : [
            { label: 'Option A', hex: OPT_DEFAULTS[0], bg: '' },
            { label: 'Option B', hex: OPT_DEFAULTS[1], bg: '' }
          ];
          newField.colorCode = collected.colorCode;
        }
        if (type === 'formula') newField.formula = formula || '{Ticket FA} - {Ticket Accepted}';
        if (type === 'button') { newField.buttonLabel = btnLabel; newField.buttonAction = btnAction; }
        stampFieldRole(newField, canRole ? roleVal : '');
        tbl.fields.push(newField);
      }

      saveState();
      syncBaseToGoogleDrive(base.id, `Perbarui struktur kolom "${name}"`);
      closeModal();
      renderBaseEditor();
      showToast(`Kolom "${name}" disimpan`);
      return;
    }

    if (action === 'delete-field') {
      const base = getActiveBase();
      const tbl = getActiveTable();
      if (tbl.fields.length <= 1) return showToast('Minimal harus ada 1 kolom');
      pushUndo();
      tbl.fields = tbl.fields.filter(f => f.id !== target.dataset.fieldId);
      saveState();
      syncBaseToGoogleDrive(base.id, 'Hapus kolom tabel');
      closeModal();
      renderBaseEditor();
      showToast('Kolom dihapus');
      return;
    }

    // Add / Delete Row & Cell Interactions
    if (action === 'add-record') {
      const base = getActiveBase();
      const tbl = getActiveTable();
      if (!canEditRecords(getCurrentUserRole(getWorkspaceForBase(base)))) {
        return showToast('Role Anda tidak memiliki izin menambah baris');
      }
      pushUndo();
      const newRec = blankRecord(tbl);
      if (typeof applyAutoNumbers === 'function') applyAutoNumbers(tbl, newRec); tbl.records.push(newRec);
      saveState();
      syncBaseToGoogleDrive(base.id, `Tambah baris baru di "${tbl.name}"`);
      renderBaseEditor();
      const rows = document.querySelectorAll('#base-data-canvas tbody tr[data-rec-row]');
      rows[rows.length - 1]?.scrollIntoView({ block: 'nearest' });
      showToast('Baris baru ditambahkan');
      return;
    }

    if (action === 'row-select') { e.stopPropagation(); return toggleRowSelect(target.dataset.recId, target.checked, e.shiftKey); }
    if (action === 'row-select-all') { e.stopPropagation(); return selectAllRows(target.checked); }
    if (action === 'bulk-delete') return bulkDeleteRows();
    if (action === 'bulk-duplicate') return bulkDuplicateRows();
    if (action === 'bulk-clear') return clearRowSelection();
    if (action === 'open-row-menu') {
      e.stopPropagation();
      const r = target.getBoundingClientRect();
      return openRowMenu(target.dataset.recId, r.left, r.bottom + 4);
    }
    if (action === 'row-menu-op') return rowMenuOp(target.dataset.op, target.dataset.recId);
    if (action === 'save-expand-record') return saveExpandRecord(target.dataset.recId);
    if (action === 'apply-template-row') return applyTemplateRow(target.dataset.recId, target.dataset.srcId);

    if (action === 'delete-record') {
      e.stopPropagation();
      const base = getActiveBase();
      const tbl = getActiveTable();
      if (!canEditRecords(getCurrentUserRole(getWorkspaceForBase(base)))) {
        return showToast('Role Anda tidak memiliki izin menghapus baris');
      }
      pushUndo();
      tbl.records = tbl.records.filter(r => r.id !== target.dataset.recId);
      saveState();
      syncBaseToGoogleDrive(base.id, `Hapus baris di "${tbl.name}"`);
      renderBaseEditor();
      showToast('Baris dihapus');
      return;
    }

    if (action === 'open-longtext-popup') {
      e.stopPropagation();
      return openLongTextPopup(target.dataset.recId, target.dataset.fieldId);
    }

    if (action === 'copy-longtext-popup') {
      const ta = document.getElementById('longtext-popup-textarea');
      if (ta) {
        ta.select();
        document.execCommand('copy');
        showToast('Teks disalin ke clipboard');
      }
      return;
    }

    if (action === 'save-longtext-popup') {
      const base = getActiveBase();
      const tbl = getActiveTable();
      const rec = tbl.records.find(r => r.id === target.dataset.recId);
      const ta = document.getElementById('longtext-popup-textarea');
      if (rec && ta) {
        pushUndo();
        rec[target.dataset.fieldId] = ta.value;
        rec._modifiedAt = nowTimestamp();
        saveState();
        syncBaseToGoogleDrive(base.id, 'Simpan teks panjang');
        closeModal();
        renderBaseEditor();
        showToast('Teks panjang disimpan');
      }
      return;
    }

    if (action === 'open-row-comments') {
      e.stopPropagation();
      return openRowCommentsModal(target.dataset.recId);
    }

    if (action === 'submit-row-comment') {
      const rec = getActiveTable().records.find(r => r.id === target.dataset.recId);
      const inp = document.getElementById('new-row-comment-input');
      const txt = (inp?.value || '').trim();
      if (!rec || !txt) return;
      rec._comments = rec._comments || [];
      rec._comments.push({ author: state.user.name, text: txt, time: nowTimestamp() });
      saveState();
      openRowCommentsModal(rec.id);
      renderBaseEditor();
      showToast('Komentar ditambahkan');
      return;
    }

    if (action === 'toggle-checkbox') {
      e.stopPropagation();
      const base = getActiveBase();
      if (!canEditRecords(getCurrentUserRole(getWorkspaceForBase(base)))) {
        return showToast('Role Anda tidak dapat mengubah checkbox');
      }
      const rec = getActiveTable().records.find(r => r.id === target.dataset.recId);
      if (rec) {
        pushUndo();
        rec[target.dataset.fieldId] = !rec[target.dataset.fieldId];
        rec._modifiedAt = nowTimestamp();
        saveState();
        syncBaseToGoogleDrive(base.id, 'Ubah status checkbox');
        renderBaseEditor();
      }
      return;
    }

    if (action === 'set-rating') {
      e.stopPropagation();
      const base = getActiveBase();
      if (!canEditRecords(getCurrentUserRole(getWorkspaceForBase(base)))) return;
      const rec = getActiveTable().records.find(r => r.id === target.dataset.recId);
      if (rec) {
        pushUndo();
        rec[target.dataset.fieldId] = Number(target.dataset.val) || 0;
        saveState();
        syncBaseToGoogleDrive(base.id, 'Ubah rating');
        renderBaseEditor();
      }
      return;
    }

    if (action === 'run-row-button') {
      e.stopPropagation();
      const tbl = getActiveTable();
      const rec = tbl.records.find(r => r.id === target.dataset.recId);
      const fld = tbl.fields.find(f => f.id === target.dataset.fieldId);
      const waRaw = String(rec?.f_wa || '081234567890').replace(/[^0-9]/g, '');
      const waIntl = waRaw.startsWith('0') ? '62' + waRaw.slice(1) : waRaw;
      if (fld?.buttonAction === 'email') {
        showToast(`Membuka draf email untuk ${rec?.f_pic || 'PIC'}`);
      } else if (fld?.buttonAction === 'toast') {
        showToast(`Aksi "${fld.buttonLabel}" dijalankan untuk ${rec?.f_title || 'baris ini'}`);
      } else {
        window.open(`https://wa.me/${waIntl}?text=${encodeURIComponent('Halo, terkait ' + (rec?.f_title || 'kampanye'))}`, '_blank', 'noopener,noreferrer');
        showToast(`Membuka WhatsApp ke ${waIntl}`);
      }
      return;
    }

    if (action === 'cell-click') {
      // Sel sedang diedit (select/input/textarea): jangan dibangun ulang, kalau tidak dropdown langsung menutup.
      if (e.target.closest && e.target.closest('select, input, textarea, option')) return;
      if (target.querySelector('select, input, textarea')) return;
      const base = getActiveBase();
      const tbl = getActiveTable();
      const rec = tbl.records.find(r => r.id === target.dataset.recId);
      const fld = tbl.fields.find(f => f.id === target.dataset.fieldId);
      if (!rec || !fld) return;
      if (fld.type === 'longtext') {
        return openLongTextPopup(rec.id, fld.id);
      }
      if (!canEditRecords(getCurrentUserRole(getWorkspaceForBase(base)))) {
        return showToast(`Role ${getCurrentUserRole(getWorkspaceForBase(base))} hanya dapat melihat data`);
      }
      startInlineCellEdit(target, rec, fld, tbl);
      return;
    }

    if (action === 'kanban-move') return;   // klik hanya membuka dropdown; pindah diproses di event 'change'

    if (action === 'remove-attachment') {
      const base = getActiveBase();
      const rec = getActiveTable().records.find(r => r.id === target.dataset.recId);
      const arr = rec?.[target.dataset.fieldId];
      if (Array.isArray(arr)) {
        pushUndo();
        arr.splice(Number(target.dataset.idx), 1);
        saveState();
        syncBaseToGoogleDrive(base.id, 'Hapus lampiran');
        closeModal();
        renderBaseEditor();
      }
      return;
    }

    if (action === 'undo') return historyStep('undo');
    if (action === 'redo') return historyStep('redo');
    if (action === 'manual-save') return manualSave();

    // Omni Drawer
    if (action === 'toggle-omni-drawer') {
      const drw = document.getElementById('omni-ai-drawer');
      drw.classList.toggle('hidden');
      applyBaseTheme();
      return;
    }
    if (action === 'close-omni-drawer') {
      document.getElementById('omni-ai-drawer').classList.add('hidden');
      return;
    }
    if (action === 'omni-preset') {
      document.getElementById('omni-drawer-input').value = target.dataset.prompt;
      submitOmniDrawer();
      return;
    }
    if (action === 'submit-omni-drawer') {
      return submitOmniDrawer();
    }

    if (action === 'open-public-form') {
      const tbl = getActiveTable();
      const firstText = tbl.fields.find(f => f.type === 'text') || tbl.fields[0];
      openModal(`
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold">Form Input Publik — ${esc(tbl.name)}</h3>
            <button type="button" data-action="close-modal" class="text-slate-400 cursor-pointer">✕</button>
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1">${esc(firstText.name)}</label>
            <input id="pub-form-title" type="text" placeholder="Masukkan nama item baru..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1">Anggaran (Rp)</label>
            <input id="pub-form-budget" type="number" value="2500000" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs">
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" data-action="close-modal" class="px-3 py-1.5 rounded-xl border text-xs cursor-pointer">Tutup</button>
            <button type="button" data-action="submit-public-form" class="px-4 py-1.5 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Kirim ke Tabel</button>
          </div>
        </div>
      `);
      return;
    }

    if (action === 'submit-public-form') {
      const base = getActiveBase();
      const tbl = getActiveTable();
      const firstText = tbl.fields.find(f => f.type === 'text') || tbl.fields[0];
      const currFld = tbl.fields.find(f => f.type === 'currency');
      const titleVal = (document.getElementById('pub-form-title')?.value || '').trim() || 'Entry dari Form Publik';
      const budgetVal = Number(document.getElementById('pub-form-budget')?.value) || 0;
      pushUndo();
      const newRec = { id: 'rpub-' + Date.now(), _createdAt: nowTimestamp(), _comments: [] };
      newRec[firstText.id] = titleVal;
      if (tbl.fields.some(f => f.id === 'f_status')) newRec.f_status = 'To do';
      if (currFld) newRec[currFld.id] = budgetVal;
      if (typeof applyAutoNumbers === 'function') applyAutoNumbers(tbl, newRec); tbl.records.push(newRec);
      saveState();
      syncBaseToGoogleDrive(base.id, `Input baru dari Form Publik (${titleVal})`);
      closeModal();
      renderBaseEditor();
      showToast('Data baru ditambahkan ke tabel');
      return;
    }

    if (action === 'notify') {
      showToast(target.dataset.msg || 'Notifikasi aktif');
    }
  });

  // Column Resize Handlers
  document.addEventListener('mousedown', (e) => {
    const handle = e.target.closest('[data-action="resize-col"]');
    if (!handle) return;
    e.preventDefault();
    e.stopPropagation();
    const fieldId = handle.dataset.fieldId;
    const tbl = getActiveTable();
    const fld = tbl.fields.find(f => f.id === fieldId);
    resizingCol = {
      fieldId,
      startX: e.clientX,
      startWidth: fld?.width || 160
    };
  });

  document.addEventListener('mousemove', (e) => {
    if (!resizingCol) return;
    const delta = e.clientX - resizingCol.startX;
    const nextW = Math.max(85, Math.min(520, resizingCol.startWidth + delta));
    const tbl = getActiveTable();
    const fld = tbl.fields.find(f => f.id === resizingCol.fieldId);
    if (fld) {
      fld.width = nextW;
      renderBaseEditor();
    }
  });

  document.addEventListener('mouseup', () => {
    if (resizingCol) {
      resizingCol = null;
      saveState();
    }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.action === 'kanban-move') {
      const base = getActiveBase();
      const rec = getActiveTable().records.find(r => r.id === t.dataset.recId);
      if (rec && rec[t.dataset.fieldId] !== t.value) {
        pushUndo();
        rec[t.dataset.fieldId] = t.value;
        saveState();
        syncBaseToGoogleDrive(base.id, 'Pindah status Kanban');
        renderBaseEditor();
      }
      return;
    }
    if (t.id === 'field-modal-type') {
      document.getElementById('field-extra-select')?.classList.toggle('hidden', !['select', 'multiselect'].includes(t.value));
      document.getElementById('field-extra-formula')?.classList.toggle('hidden', t.value !== 'formula');
      document.getElementById('field-extra-button')?.classList.toggle('hidden', t.value !== 'button');
      return;
    }

    if (t.dataset.action === 'change-member-role') {
      const ws = state.workspaces.find(w => w.id === t.dataset.wsId);
      if (!ws || !canConfigureBase(getCurrentUserRole(ws))) return;
      const mem = (ws.members || []).find(m => lc(m.email) === lc(t.dataset.email));
      if (mem) {
        mem.role = t.value;
        saveState();
        showToast(`Role ${mem.email} diubah menjadi ${t.value}`);
        if (!document.getElementById('screen-base').classList.contains('hidden')) renderBaseEditor();
      }
      return;
    }

    if (t.id === 'analytics-ws-select') {
      syncAnalyticsDependentSelectors();
      renderAnalyticsDashboard();
    } else if (t.id === 'analytics-base-select') {
      syncAnalyticsTableSelector();
      renderAnalyticsDashboard();
    } else if (t.id === 'analytics-table-select') {
      syncAnalyticsPivotOptions();
      renderAnalyticsDashboard();
    } else if (t.id === 'analytics-pivot-group') {
      renderAnalyticsDashboard();
    } else if (['base-group-select', 'base-status-filter'].includes(t.id)) {
      renderBaseEditor();
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'home-search-input') renderHomeDashboard();
    else if (t.id === 'base-search-input') renderBaseEditor();
  });

  document.addEventListener('keydown', (e) => {
    const mod = e.metaKey || e.ctrlKey;
    const key = String(e.key || '').toLowerCase();
    if (e.key === 'Enter' && e.target && e.target.closest && e.target.closest('#firetable-auth-form') && e.target.tagName === 'INPUT') {
      e.preventDefault();
      handleFirebaseAuth(e.target.closest('#firetable-auth-form').dataset.mode || 'signin');
      return;
    }
    if (mod && key === 's') {
      e.preventDefault();                              // cegah dialog "Simpan halaman" bawaan browser
      manualSave();
      return;
    }
    if (mod && (key === 'z' || key === 'y')) {
      const el = document.activeElement;
      const typing = el && !(el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
      const baseOpen = !document.getElementById('screen-base')?.classList.contains('hidden')
        && document.getElementById('modal-backdrop')?.classList.contains('hidden');
      if (!typing && baseOpen) {                       // saat mengetik, biarkan undo bawaan kolom teks
        e.preventDefault();
        historyStep(key === 'y' || e.shiftKey ? 'redo' : 'undo');
        return;
      }
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (!document.getElementById('screen-home').classList.contains('hidden')) {
        document.getElementById('home-search-input')?.focus();
      } else if (!document.getElementById('screen-base').classList.contains('hidden')) {
        document.getElementById('base-search-input')?.focus();
      }
    }
    if (e.key === 'Escape') {
      closeModal();
      document.getElementById('table-context-menu')?.classList.add('hidden');
      document.querySelectorAll('.mega-menu-panel, .dropdown-panel').forEach(p => p.classList.add('hidden'));
    }
  });

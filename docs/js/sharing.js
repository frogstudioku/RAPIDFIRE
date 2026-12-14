/* Workspace bersama: data tersimpan di koleksi bersama Firestore, undangan anggota, dan pembaruan langsung. */
'use strict';

  // Model data di Firestore:
  //   workspaces/{wsId}                 -> nama, pemilik, daftar anggota (untuk tampilan)
  //   workspaces/{wsId}/bases/{baseId}  -> satu dokumen per base (field "base", nomor "rev")
  //   memberships/{wsId__email}         -> keanggotaan/undangan: role + status (pending/active)
  //   users/{uid}/appData/main          -> pengaturan pribadi saja (tampilan, filter, dll.)
  // State di memori tetap berbentuk lama (state.workspaces, state.bases) agar seluruh UI tidak berubah.

  const ROLE_IDS = ['Creator', 'Editor', 'Commenter', 'Read only'];
  const SHARED = {
    shadow: { ws: {}, bases: {} },   // salinan terakhir yang diketahui ada di cloud
    unsubs: [],
    chain: Promise.resolve(),
    lastToastAt: 0,
    renderTimer: null,
    accessLost: {},
    mine: {}                          // rev yang kita tulis sendiri per base (untuk mengenali gema snapshot)
  };

  const lc = v => String(v || '').trim().toLowerCase();
  const clone = o => JSON.parse(JSON.stringify(o));
  const memId = (wsId, email) => wsId + '__' + lc(email);
  const tsNow = () => firebase.firestore.FieldValue.serverTimestamp();
  const wsRef = id => firestore.collection('workspaces').doc(id);
  const baseRef = (wsId, id) => wsRef(wsId).collection('bases').doc(id);
  const memRef = (wsId, email) => firestore.collection('memberships').doc(memId(wsId, email));
  const myEmail = () => lc(firebaseAuth?.currentUser?.email);

  function cloudBase(b) { const c = clone(b); delete c._rev; return c; }
  function memberListOf(ws) {
    return (ws.members || []).map(m => ({
      email: lc(m.email),
      role: ROLE_IDS.includes(m.role) ? m.role : 'Read only',
      status: ['active', 'declined'].includes(m.status) ? m.status : 'pending',
      invitedAt: m.invitedAt || ''
    }));
  }
  function wsMeta(ws) {
    return JSON.stringify({ n: ws.name, m: memberListOf(ws).map(m => [m.email, m.role, m.status]).sort() });
  }
  function roleMap(ws) {
    const o = {};
    (ws.members || []).forEach(m => { o[lc(m.email)] = m.role; });
    return o;
  }
  function personalPayload(src, user) {
    const p = Object.assign({}, src, { workspaces: [], bases: [] });
    delete p.pendingInvites;
    const out = JSON.parse(JSON.stringify(p));
    out.isAuthenticated = true;
    const name = user.displayName || out.user?.name || user.email;
    out.user = {
      name,
      email: user.email,
      initials: String(name || 'U').split(/\s+/).filter(Boolean).map(x => x[0]).join('').slice(0, 2).toUpperCase(),
      title: out.user?.title || '',
      team: out.user?.team || '',
      photo: out.user?.photo || ''
    };
    return { state: out, migratedToShared: true, updatedAt: tsNow(), schemaVersion: 2 };
  }
  function rebuildShadow() {
    SHARED.shadow = { ws: {}, bases: {} };
    state.workspaces.forEach(ws => {
      SHARED.shadow.ws[ws.id] = { meta: wsMeta(ws), members: roleMap(ws) };
    });
    state.bases.forEach(b => {
      SHARED.shadow.bases[b.id] = { json: JSON.stringify(cloudBase(b)), wsId: b.workspaceId };
    });
  }

  // -----------------------------------------------------------------------
  // Pemindahan data lama (satu dokumen per pengguna) ke workspace bersama
  // -----------------------------------------------------------------------
  async function migrateLegacyToShared(user, personal) {
    const tag = String(user.uid).slice(0, 10);
    const email = lc(user.email);
    const wsList = personal.workspaces || [];
    const baseList = personal.bases || [];
    const wsMap = {}, baseMap = {};
    wsList.forEach(ws => { if (!String(ws.id).includes(tag)) wsMap[ws.id] = ws.id + '-' + tag; });
    baseList.forEach(b => { if (!String(b.id).includes(tag)) baseMap[b.id] = b.id + '-' + tag; });

    // Ubah ID yang bisa bentrok antar pengguna, lalu perbarui semua rujukannya.
    wsList.forEach(ws => { if (wsMap[ws.id]) ws.id = wsMap[ws.id]; });
    baseList.forEach(b => {
      if (wsMap[b.workspaceId]) b.workspaceId = wsMap[b.workspaceId];
      if (baseMap[b.id]) b.id = baseMap[b.id];
    });
    if (baseMap[personal.activeBaseId]) personal.activeBaseId = baseMap[personal.activeBaseId];
    if (wsMap[personal.activeWorkspaceFilter]) personal.activeWorkspaceFilter = wsMap[personal.activeWorkspaceFilter];

    for (const ws of wsList) {
      const members = (ws.members || [])
        .map(m => ({ email: lc(m.email), role: ROLE_IDS.includes(m.role) ? m.role : 'Read only', status: 'pending', invitedAt: m.invitedAt || '' }))
        .filter(m => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email) && m.email !== email);
      const seen = new Set();
      ws.members = members.filter(m => !seen.has(m.email) && seen.add(m.email));
      ws.ownerEmail = email;
      await createWorkspaceInCloud(ws, user);
    }
    for (const b of baseList) {
      if (!wsList.some(w => w.id === b.workspaceId)) continue;
      const json = JSON.stringify(cloudBase(b));
      if (json.length > 900 * 1024) throw new Error('Base "' + (b.name || b.id) + '" terlalu besar untuk dipindahkan (maks. 900 KB).');
      await baseRef(b.workspaceId, b.id).set({ base: JSON.parse(json), rev: 1, wsId: b.workspaceId, updatedAt: tsNow(), updatedBy: email });
    }
  }

  async function createWorkspaceInCloud(ws, user) {
    const email = lc(user.email);
    // Idempoten: bila keanggotaan pemilik sudah ada, workspace sudah dibuat pada percobaan sebelumnya.
    const already = (await memRef(ws.id, email).get()).exists;
    if (!already) {
      const batch = firestore.batch();
      batch.set(wsRef(ws.id), {
        name: ws.name, ownerUid: user.uid, ownerEmail: email,
        memberList: memberListOf(ws), createdAt: tsNow(), updatedAt: tsNow()
      });
      batch.set(memRef(ws.id, email), {
        wsId: ws.id, wsName: ws.name, email, role: 'Creator', status: 'active',
        uid: user.uid, invitedBy: email, invitedAt: tsNow()
      });
      await batch.commit();
    }
    ws.ownerUid = user.uid;
    for (const m of ws.members || []) {
      try { await writeInvite(ws, m); } catch (error) { if (!already) throw error; }
    }
  }

  async function writeInvite(ws, m) {
    await memRef(ws.id, m.email).set({
      wsId: ws.id, wsName: ws.name, email: lc(m.email),
      role: ROLE_IDS.includes(m.role) ? m.role : 'Read only',
      status: 'pending', invitedBy: myEmail(), invitedAt: tsNow()
    });
  }

  // -----------------------------------------------------------------------
  // Memuat workspace, base, dan undangan milik pengguna dari cloud
  // -----------------------------------------------------------------------
  async function loadSharedData(user, target) {
    const email = lc(user.email);
    const snap = await firestore.collection('memberships').where('email', '==', email).get();
    const active = [], pending = [];
    snap.forEach(d => { const m = d.data(); (m.status === 'active' ? active : pending).push(m); });

    const workspaces = [], bases = [];
    await Promise.all(active.map(async m => {
      try {
        const ref = wsRef(m.wsId);
        const [ws, bs] = await Promise.all([ref.get(), ref.collection('bases').get()]);
        if (!ws.exists) return;
        const w = ws.data();
        workspaces.push({
          id: ws.id, name: w.name, ownerEmail: w.ownerEmail, ownerUid: w.ownerUid,
          members: (w.memberList || []).map(x => Object.assign({}, x))
        });
        bs.forEach(d => {
          const data = d.data();
          const b = data.base || {};
          b.id = d.id; b.workspaceId = ws.id; b._rev = data.rev || 0;
          bases.push(b);
        });
      } catch (error) {
        console.warn('Workspace tidak dapat dimuat:', m.wsId, error);
      }
    }));
    workspaces.sort((a, b) => (a.ownerEmail === email ? 0 : 1) - (b.ownerEmail === email ? 0 : 1) || String(a.name).localeCompare(String(b.name)));

    target.workspaces = workspaces;
    target.bases = bases;
    target.pendingInvites = pending;
    if (!bases.some(b => b.id === target.activeBaseId)) {
      target.activeBaseId = bases[0]?.id || '';
      target.activeTableId = bases[0]?.tables?.[0]?.id || '';
    }
    if (target.activeWorkspaceFilter !== 'ALL' && !workspaces.some(w => w.id === target.activeWorkspaceFilter)) {
      target.activeWorkspaceFilter = 'ALL';
    }
  }

  // -----------------------------------------------------------------------
  // Menyimpan perubahan lokal ke cloud (hanya yang berubah, sesuai role)
  // -----------------------------------------------------------------------
  function flushCloudSync() {
    clearTimeout(cloudSaveTimer);
    cloudSaveTimer = null;
    SHARED.chain = SHARED.chain.then(runCloudSync, runCloudSync);
    return SHARED.chain;
  }

  async function runCloudSync() {
    const user = firebaseAuth?.currentUser;
    if (!firestore || !user || !isVerifiedUser(user) || !state.isAuthenticated || cloudLoadInProgress) return { ok: false };
    let ok = true;
    try {
      const payload = personalPayload(state, user);
      if (JSON.stringify(payload.state).length > 900 * 1024) {
        ok = false;
        showToast('Pengaturan pribadi terlalu besar untuk disimpan.');
      } else {
        await firestore.collection('users').doc(user.uid).collection('appData').doc('main').set(payload);
      }
    } catch (error) {
      ok = false;
      reportSyncError('Gagal menyimpan pengaturan', error);
    }
    try {
      await syncSharedToCloud(user);
    } catch (error) {
      ok = false;
      reportSyncError('Gagal menyimpan ke cloud', error);
    }
    return { ok };
  }

  function reportSyncError(prefix, error) {
    console.error(prefix + ':', error);
    if (Date.now() - SHARED.lastToastAt < 8000) return;
    SHARED.lastToastAt = Date.now();
    const denied = error?.code === 'permission-denied';
    showToast(prefix + ': ' + (denied ? 'akses ditolak oleh Rules (cek peran Anda atau Firestore Rules).' : (error.message || 'periksa koneksi')));
  }

  async function syncSharedToCloud(user) {
    const email = lc(user.email);

    for (const ws of state.workspaces) {
      let sh = SHARED.shadow.ws[ws.id];
      if (!sh) {
        if (lc(ws.ownerEmail) !== email) continue;     // workspace milik orang lain tidak dibuat dari sini
        (ws.members || []).forEach(m => { m.status = m.status || 'pending'; });
        await createWorkspaceInCloud(ws, user);
        SHARED.shadow.ws[ws.id] = { meta: wsMeta(ws), members: roleMap(ws) };
        continue;
      }
      if (getCurrentUserRole(ws) !== 'Creator' || wsMeta(ws) === sh.meta) continue;

      const cur = {};
      (ws.members || []).forEach(m => { cur[lc(m.email)] = m; });
      for (const [e, m] of Object.entries(cur)) {
        if (!(e in sh.members)) await writeInvite(ws, m);
        else if (sh.members[e] !== m.role) await memRef(ws.id, e).update({ role: m.role });
      }
      for (const e of Object.keys(sh.members)) {
        if (!cur[e]) { try { await memRef(ws.id, e).delete(); } catch (error) { if (error.code !== 'not-found') throw error; } }
      }
      let prevName = null; try { prevName = JSON.parse(sh.meta).n; } catch {}
      await wsRef(ws.id).update({ name: ws.name, memberList: memberListOf(ws), updatedAt: tsNow() });
      if (prevName !== null && prevName !== ws.name) {       // undangan/keanggotaan ikut menampilkan nama baru
        for (const e of Object.keys(cur)) {
          if (e === lc(ws.ownerEmail) || !(e in sh.members)) continue;
          try { await memRef(ws.id, e).update({ wsName: ws.name }); } catch (err) { console.warn('wsName:', err.message || err); }
        }
      }
      sh.members = roleMap(ws);
      sh.meta = wsMeta(ws);
    }

    for (const b of state.bases) {
      const ws = state.workspaces.find(w => w.id === b.workspaceId);
      if (!ws || !SHARED.shadow.ws[ws.id]) continue;
      const json = JSON.stringify(cloudBase(b));
      if (SHARED.shadow.bases[b.id]?.json === json) continue;
      const role = getCurrentUserRole(ws);
      if (!canEditRecords(role) || (!SHARED.shadow.bases[b.id] && role !== 'Creator')) {
        SHARED.shadow.bases[b.id] = { json, wsId: ws.id };
        if (Date.now() - SHARED.lastToastAt > 8000) {
          SHARED.lastToastAt = Date.now();
          showToast('Role ' + role + ' tidak dapat mengubah data. Perubahan ini tidak disimpan ke cloud.');
        }
        continue;
      }
      if (json.length > 900 * 1024) {
        showToast('Base "' + (b.name || b.id) + '" terlalu besar untuk disimpan (maks. 900 KB).');
        continue;
      }
      try {
        await pushBase(ws, b, json);
      } catch (error) {
        if (error.code === 'rev-conflict') {
          await resolveConflict(ws.id, b);
          continue;
        }
        throw error;
      }
    }

    for (const id of Object.keys(SHARED.shadow.bases)) {
      if (state.bases.some(b => b.id === id)) continue;
      const wsId = SHARED.shadow.bases[id].wsId;
      const ws = state.workspaces.find(w => w.id === wsId);
      if (!ws) { delete SHARED.shadow.bases[id]; continue; }
      if (getCurrentUserRole(ws) !== 'Creator') { delete SHARED.shadow.bases[id]; continue; }
      await baseRef(wsId, id).delete();
      delete SHARED.shadow.bases[id];
    }
  }

  async function pushBase(ws, b, json) {
    const ref = baseRef(ws.id, b.id);
    let newRev = 0;
    await firestore.runTransaction(async tx => {
      const snap = await tx.get(ref);
      const serverRev = snap.exists ? (snap.data().rev || 0) : 0;
      if (snap.exists && serverRev !== (b._rev || 0)) {
        const e = new Error('Base diubah oleh anggota lain.');
        e.code = 'rev-conflict';
        throw e;
      }
      newRev = serverRev + 1;
      (SHARED.mine[b.id] || (SHARED.mine[b.id] = new Set())).add(newRev);   // tandai rev ini milik kita (untuk mengenali gema)
      tx.set(ref, { base: JSON.parse(json), rev: newRev, wsId: ws.id, updatedAt: tsNow(), updatedBy: myEmail() });
    });
    b._rev = newRev;
    SHARED.shadow.bases[b.id] = { json, wsId: ws.id };
  }

  async function resolveConflict(wsId, local) {
    const snap = await baseRef(wsId, local.id).get();
    if (snap.exists && applyRemoteBase(wsId, snap.id, snap.data(), true)) {
      showToast('"' + (local.name || 'Base') + '" baru saja diubah anggota lain. Data terbaru dimuat; perubahan terakhir Anda tidak tersimpan.');
      scheduleRemoteRender();
    }
  }

  // -----------------------------------------------------------------------
  // Pembaruan langsung dari anggota lain
  // -----------------------------------------------------------------------
  function applyRemoteBase(wsId, id, data, force) {
    const rev = data.rev || 0;
    const nb = data.base || {};
    nb.id = id; nb.workspaceId = wsId; nb._rev = rev;
    const idx = state.bases.findIndex(b => b.id === id);
    if (idx >= 0) {
      if (!force && rev <= (state.bases[idx]._rev || 0)) return false;
      // Gema dari tulisan kita sendiri: cukup perbarui _rev, jangan timpa data lokal dan jangan hapus riwayat Undo.
      if (!force && data.updatedBy === myEmail() && SHARED.mine[id] && SHARED.mine[id].has(rev)) {
        state.bases[idx]._rev = Math.max(state.bases[idx]._rev || 0, rev);
        return false;
      }
      state.bases[idx] = nb;
    } else {
      state.bases.push(nb);
    }
    SHARED.shadow.bases[id] = { json: JSON.stringify(cloudBase(nb)), wsId };
    historyAdopt(nb);
    return true;
  }

  function startSharedListeners() {
    stopSharedListeners();
    state.workspaces.forEach(ws => {
      SHARED.unsubs.push(wsRef(ws.id).collection('bases').onSnapshot(snap => {
        let changed = false;
        snap.docChanges().forEach(ch => {
          if (ch.type === 'removed') {
            const before = state.bases.length;
            state.bases = state.bases.filter(b => b.id !== ch.doc.id);
            delete SHARED.shadow.bases[ch.doc.id];
            if (state.bases.length !== before) changed = true;
          } else if (applyRemoteBase(ws.id, ch.doc.id, ch.doc.data(), false)) {
            changed = true;
            if (typeof gdriveRemoteChanged === 'function') gdriveRemoteChanged(ch.doc.id);
          }
        });
        if (changed) scheduleRemoteRender();
      }, error => handleAccessLost(ws.id, error)));

      SHARED.unsubs.push(wsRef(ws.id).onSnapshot(snap => {
        if (!snap.exists) return handleAccessLost(ws.id, null);
        const w = snap.data();
        const local = state.workspaces.find(x => x.id === ws.id);
        if (!local) return;
        const next = { name: w.name, members: (w.memberList || []).map(x => Object.assign({}, x)) };
        const before = wsMeta(local);
        local.name = next.name;
        local.members = next.members;
        if (wsMeta(local) !== before) {
          const sh = SHARED.shadow.ws[ws.id] || (SHARED.shadow.ws[ws.id] = { meta: '', members: {} });
          sh.meta = wsMeta(local);
          sh.members = roleMap(local);
          scheduleRemoteRender();
        }
      }, error => handleAccessLost(ws.id, error)));
    });
  }

  function stopSharedListeners() {
    SHARED.unsubs.forEach(u => { try { u(); } catch {} });
    SHARED.unsubs = [];
  }

  function resetSharedState() {
    stopSharedListeners();
    SHARED.shadow = { ws: {}, bases: {} };
    SHARED.accessLost = {};
    clearTimeout(SHARED.renderTimer);
  }

  function handleAccessLost(wsId, error) {
    if (SHARED.accessLost[wsId]) return;
    if (error && error.code && error.code !== 'permission-denied') { console.warn('Listener error:', error); return; }
    SHARED.accessLost[wsId] = true;
    const ws = state.workspaces.find(w => w.id === wsId);
    state.workspaces = state.workspaces.filter(w => w.id !== wsId);
    state.bases = state.bases.filter(b => b.workspaceId !== wsId);
    delete SHARED.shadow.ws[wsId];
    Object.keys(SHARED.shadow.bases).forEach(id => { if (SHARED.shadow.bases[id].wsId === wsId) delete SHARED.shadow.bases[id]; });
    if (state.activeWorkspaceFilter === wsId) state.activeWorkspaceFilter = 'ALL';
    showToast('Akses Anda ke workspace "' + (ws?.name || wsId) + '" telah dicabut.');
    scheduleRemoteRender();
  }

  function scheduleRemoteRender(attempt = 0) {
    clearTimeout(SHARED.renderTimer);
    SHARED.renderTimer = setTimeout(() => {
      const el = document.activeElement;
      const typing = el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) && el.closest('#screen-base, #screen-home');
      if (typing && attempt < 10) return scheduleRemoteRender(attempt + 1);
      const visible = id => !document.getElementById(id)?.classList.contains('hidden');
      if (visible('screen-base')) {
        if (!state.bases.some(b => b.id === state.activeBaseId)) { enterWorkspace(); return; }
        renderBaseEditor();
      } else if (visible('screen-home')) {
        renderHomeDashboard();
      }
    }, 1200);
  }

  // -----------------------------------------------------------------------
  // Undangan: kirim, terima, tolak, dan status anggota
  // -----------------------------------------------------------------------
  async function inviteMember(wsId, emailRaw, role) {
    const email = lc(emailRaw);
    const ws = state.workspaces.find(w => w.id === wsId);
    if (!ws) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showToast('Masukkan alamat email yang valid');
    if (!canConfigureBase(getCurrentUserRole(ws))) return showToast('Hanya role Creator yang dapat mengundang anggota');
    if (email === lc(ws.ownerEmail) || email === myEmail()) return showToast('Email itu sudah menjadi pemilik workspace.');
    if (!ROLE_IDS.includes(role)) role = 'Editor';

    ws.members = ws.members || [];
    const existing = ws.members.find(m => lc(m.email) === email);
    if (existing) {
      existing.role = role;
      if (existing.status === 'declined') {
        existing.status = 'pending';
        existing.invitedAt = nowTimestamp();
        if (SHARED.shadow.ws[ws.id]) delete SHARED.shadow.ws[ws.id].members[email];   // paksa buat ulang dokumen undangan
      }
    } else {
      ws.members.push({ email, role, status: 'pending', invitedAt: nowTimestamp() });
    }
    showToast('Menyimpan undangan…');
    const res = await flushCloudSync();
    if (res.ok) {
      if (emailjsConfigured()) {
        const r = await sendInviteEmailAuto(ws.id, email);
        openInviteEmailModal(ws.id, email, true, r);
      } else {
        openInviteEmailModal(ws.id, email, true);
      }
    } else {
      openWorkspaceInviteModal(ws.id);
      showToast('Undangan belum tersimpan di cloud. Periksa koneksi lalu coba lagi.');
    }
  }

  async function refreshMemberStatuses(ws) {
    if (!firestore || !ws || getCurrentUserRole(ws) !== 'Creator') return false;
    let changed = false;
    await Promise.all((ws.members || []).filter(m => m.status !== 'active' && m.status !== 'declined').map(async m => {
      try {
        const s = await memRef(ws.id, m.email).get();
        if (s.exists && s.data().status === 'active') { m.status = 'active'; changed = true; }
        else if (!s.exists && SHARED.shadow.ws[ws.id]?.members[lc(m.email)] !== undefined) { m.status = 'declined'; changed = true; }
      } catch (error) { console.warn('Status anggota tidak terbaca:', error); }
    }));
    if (changed) saveState();
    return changed;
  }

  function memberStatusBadge(m) {
    if (m.status === 'active') return '<span class="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">Aktif</span>';
    if (m.status === 'declined') return '<span class="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">Ditolak</span>';
    return '<span class="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold">Menunggu</span>';
  }

  function renderPendingInvitesBanner() {
    const home = document.getElementById('screen-home');
    if (!home) return;
    let el = document.getElementById('pending-invites-banner');
    const n = (state.pendingInvites || []).length;
    if (!n) { el?.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'pending-invites-banner';
      document.getElementById('home-top-header')?.insertAdjacentElement('afterend', el);
    }
    el.className = 'px-4 py-2.5 bg-blue-50 border-b border-blue-100 text-xs flex items-center justify-between gap-3';
    el.innerHTML = `<span class="text-slate-700">Anda memiliki <strong>${n}</strong> undangan workspace yang menunggu.</span>
      <button type="button" data-action="open-pending-invites" class="px-3 py-1.5 rounded-lg bg-[#166ee1] text-white font-semibold cursor-pointer">Lihat Undangan</button>`;
  }

  function openPendingInvitesModal() {
    const list = state.pendingInvites || [];
    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold">Undangan Workspace</h3>
          <button type="button" data-action="close-modal" class="text-slate-400 cursor-pointer" aria-label="Tutup">✕</button>
        </div>
        ${list.length ? list.map(inv => `
          <div class="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <div class="text-sm font-bold text-slate-900 truncate">${esc(inv.wsName || inv.wsId)}</div>
              <div class="text-[11px] text-slate-500">Diundang oleh ${esc(inv.invitedBy || '-')} sebagai <strong>${esc(inv.role)}</strong></div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" data-action="decline-invite" data-ws-id="${esc(inv.wsId)}" class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer">Tolak</button>
              <button type="button" data-action="accept-invite" data-ws-id="${esc(inv.wsId)}" class="px-3 py-1.5 rounded-lg bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Terima</button>
            </div>
          </div>`).join('') : '<p class="text-sm text-slate-500">Tidak ada undangan yang menunggu.</p>'}
      </div>
    `);
  }

  async function acceptInvite(wsId) {
    const user = firebaseAuth?.currentUser;
    if (!user) return;
    try {
      await flushCloudSync();
      await memRef(wsId, user.email).update({ status: 'active', uid: user.uid, acceptedAt: tsNow() });
      cloudLoadInProgress = true;
      try { await loadSharedData(user, state); } finally { cloudLoadInProgress = false; }
      rebuildShadow();
      historyReset();
      startSharedListeners();
      closeModal();
      renderHomeDashboard();
      showToast('Anda bergabung ke workspace.');
    } catch (error) {
      console.error('Gagal menerima undangan:', error);
      showToast('Gagal menerima undangan: ' + (error.message || 'coba lagi'));
    }
  }

  async function declineInvite(wsId) {
    const user = firebaseAuth?.currentUser;
    if (!user) return;
    try {
      await memRef(wsId, user.email).delete();
      state.pendingInvites = (state.pendingInvites || []).filter(i => i.wsId !== wsId);
      renderPendingInvitesBanner();
      if (state.pendingInvites.length) openPendingInvitesModal(); else closeModal();
      showToast('Undangan ditolak.');
    } catch (error) {
      showToast('Gagal menolak undangan: ' + (error.message || 'coba lagi'));
    }
  }

  // -----------------------------------------------------------------------
  // Email undangan: pesan siap kirim lewat Gmail / aplikasi email / salin
  // (dikirim dari email Anda sendiri, jadi tidak butuh server atau layanan pihak ketiga)
  // -----------------------------------------------------------------------
  function appBaseUrl() {
    try { return new URL('.', location.href).href.replace(/\/$/, ''); } catch { return location.origin; }
  }

  function inviteEmailContent(ws, m) {
    const inviter = state.user?.name || state.user?.email || tr('Rekan Anda');
    const url = appBaseUrl();
    const subject = tr('Undangan bergabung ke workspace "' + ws.name + '" di Firetable');
    const body = [
      tr('Halo,'),
      '',
      tr(inviter + ' (' + (state.user?.email || '') + ') mengundang Anda ke workspace "' + ws.name + '" di Firetable dengan peran ' + m.role + '.'),
      '',
      tr('Cara bergabung:'),
      tr('1. Buka ' + url),
      tr('2. Masuk atau daftar memakai email ini: ' + lc(m.email) + ' (verifikasi email jika diminta).'),
      tr('3. Setelah masuk, jendela "Undangan Workspace" akan muncul. Klik Terima.'),
      '',
      tr('Salam,'),
      inviter
    ].join('\n');
    return { subject, body, to: lc(m.email) };
  }

  function openInviteEmailModal(wsId, email, justSaved = false, auto = null) {
    const ws = state.workspaces.find(w => w.id === wsId);
    const m = (ws?.members || []).find(x => lc(x.email) === lc(email));
    if (!ws || !m) return;
    const c = inviteEmailContent(ws, m);
    const gmail = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(c.to) + '&su=' + encodeURIComponent(c.subject) + '&body=' + encodeURIComponent(c.body);
    const mailto = 'mailto:' + encodeURIComponent(c.to) + '?subject=' + encodeURIComponent(c.subject) + '&body=' + encodeURIComponent(c.body);
    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold">Kirim email undangan</h3>
          <button type="button" data-action="close-modal" class="text-slate-400 cursor-pointer" aria-label="Tutup">✕</button>
        </div>
        ${auto && auto.ok ? '<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">Email undangan terkirim otomatis ke <strong>' + esc(c.to) + '</strong>. Minta penerima memeriksa kotak masuk dan folder spam.</div>' : ''}
        ${auto && !auto.ok ? '<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">Email otomatis gagal: ' + esc(auto.error) + ' Gunakan salah satu tombol di bawah untuk mengirim manual.</div>' : ''}
        ${!auto && justSaved ? '<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">Undangan sudah tersimpan. Langkah terakhir: kirim emailnya ke <strong>' + esc(c.to) + '</strong>.</div>' : ''}
        <div class="space-y-1.5">
          <div class="text-[11px] font-bold text-slate-500 uppercase">Kepada</div>
          <div class="text-sm font-semibold">${esc(c.to)}</div>
          <div class="text-[11px] font-bold text-slate-500 uppercase pt-1">Subjek</div>
          <div class="text-sm">${esc(c.subject)}</div>
          <div class="text-[11px] font-bold text-slate-500 uppercase pt-1">Pesan</div>
          <textarea id="invite-email-body" readonly rows="9" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs leading-relaxed">${esc(c.body)}</textarea>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <button type="button" data-action="back-to-invite" data-ws-id="${esc(ws.id)}" class="text-xs font-semibold text-[#166ee1] underline underline-offset-2 cursor-pointer">← Kembali</button>
          <div class="flex flex-wrap items-center gap-2">
            ${emailjsConfigured() && m.status !== 'active' ? `<button type="button" data-action="send-auto-invite" data-ws-id="${esc(ws.id)}" data-email="${esc(c.to)}" class="px-3 py-2 rounded-xl border border-[#166ee1] text-[#166ee1] text-xs font-semibold cursor-pointer">Kirim otomatis</button>` : ''}
            <button type="button" data-action="copy-invite-text" class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer">Salin pesan</button>
            <a href="${esc(mailto)}" class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold">Aplikasi email</a>
            <a href="${esc(gmail)}" target="_blank" rel="noopener" class="px-3 py-2 rounded-xl bg-[#166ee1] text-white text-xs font-semibold">Buka di Gmail</a>
          </div>
        </div>
        <p class="text-[10px] text-slate-400 leading-snug">Email dikirim dari akun email Anda sendiri. Penerima tetap harus login dengan email di atas agar undangan muncul.</p>
      </div>
    `);
  }

  function copyInviteText() {
    const ta = document.getElementById('invite-email-body');
    if (!ta) return;
    const done = () => showToast('Pesan disalin.');
    const fallback = () => { ta.select(); try { document.execCommand('copy'); done(); } catch { showToast('Tidak bisa menyalin otomatis. Pilih teks lalu salin manual.'); } };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(ta.value).then(done, fallback); else fallback();
  }

  // -----------------------------------------------------------------------
  // Pengiriman email otomatis lewat EmailJS (opsional, aktif bila EMAILJS_CONFIG terisi)
  // -----------------------------------------------------------------------
  function emailjsConfigured() {
    return Boolean(EMAILJS_CONFIG.serviceId && EMAILJS_CONFIG.templateId && EMAILJS_CONFIG.publicKey);
  }

  function emailQuotaOk() {
    const key = 'firetable_email_usage_' + (firebaseAuth?.currentUser?.uid || 'guest');
    const today = new Date().toISOString().slice(0, 10);
    let rec = { day: today, n: 0 };
    try { rec = JSON.parse(localStorage.getItem(key) || 'null') || rec; } catch {}
    if (rec.day !== today) rec = { day: today, n: 0 };
    if (rec.n >= (EMAILJS_CONFIG.dailyLimitPerUser || 20)) return false;
    rec.n += 1;
    try { localStorage.setItem(key, JSON.stringify(rec)); } catch {}
    return true;
  }

  async function sendInviteEmailAuto(wsId, email) {
    const ws = state.workspaces.find(w => w.id === wsId);
    const m = (ws?.members || []).find(x => lc(x.email) === lc(email));
    if (!ws || !m) return { ok: false, error: 'Anggota tidak ditemukan.' };
    if (!emailjsConfigured()) return { ok: false, error: 'Email otomatis belum dikonfigurasi.' };
    if (getCurrentUserRole(ws) !== 'Creator') return { ok: false, error: 'Hanya Creator yang dapat mengirim undangan.' };
    if (m.status === 'active') return { ok: false, error: 'Anggota ini sudah bergabung.' };
    if (!emailQuotaOk()) return { ok: false, error: 'Batas pengiriman email hari ini tercapai.' };
    const cut = (v, n) => String(v || '').replace(/[\r\n]+/g, ' ').slice(0, n);
    try {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: EMAILJS_CONFIG.serviceId,
          template_id: EMAILJS_CONFIG.templateId,
          user_id: EMAILJS_CONFIG.publicKey,
          template_params: {
            to_email: lc(m.email),
            inviter_name: cut(state.user?.name || state.user?.email, 60),
            reply_to: lc(state.user?.email),
            workspace_name: cut(ws.name, 80),
            role: cut(m.role, 20),
            app_url: appBaseUrl()
          }
        })
      });
      if (!res.ok) return { ok: false, error: 'EmailJS menolak permintaan (' + res.status + '): ' + cut(await res.text(), 120) };
      return { ok: true };
    } catch (error) {
      return { ok: false, error: 'Tidak dapat menghubungi EmailJS: ' + (error.message || 'periksa koneksi') };
    }
  }

  async function sendAutoAndShow(wsId, email) {
    showToast('Mengirim email…');
    const r = await sendInviteEmailAuto(wsId, email);
    openInviteEmailModal(wsId, email, true, r);
  }

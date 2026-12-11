/* Teams: daftar anggota workspace beserta foto, jabatan, tim, dan role. */
'use strict';

  const TEAM_ROLE_CLASS = { 'Creator': 'role-creator', 'Editor': 'role-editor', 'Commenter': 'role-commenter', 'Read only': 'role-readonly' };

  function profilesRef(wsId) { return firestore.collection('workspaces').doc(wsId).collection('profiles'); }

  // Publikasikan profil sendiri ke setiap workspace yang saya ikuti, agar anggota lain bisa melihatnya.
  async function publishMyProfile(onlyWsId) {
    const cu = firebaseAuth?.currentUser;
    if (!firestore || !cu || !state.user || !isVerifiedUser(cu)) return;
    const email = String(cu.email || '').trim().toLowerCase();
    const u = state.user;
    const data = { name: u.name || '', title: u.title || '', team: u.team || '', photo: u.photo || '', updatedAt: tsNow() };
    const list = (state.workspaces || []).filter(w => (!onlyWsId || w.id === onlyWsId) &&
      (String(w.ownerEmail || '').toLowerCase() === email ||
       (w.members || []).some(m => String(m.email).toLowerCase() === email && m.status === 'active')));
    for (const ws of list) {
      try { await profilesRef(ws.id).doc(email).set(data); }
      catch (err) { console.warn('Profil belum bisa dipublikasikan (periksa Firestore Rules):', err.message || err); }
    }
  }

  function teamAvatar(p, size) {
    const st = `width:${size}px;height:${size}px;font-size:${Math.round(size / 3)}px;` + (p.photo ? `background-image:url('${p.photo}');` : '');
    return `<div class="team-avatar" style="${st}">${p.photo ? '' : esc(userInitials(p.name || p.email))}</div>`;
  }

  function teamCardHtml(p) {
    const role = esc(p.role);
    return `<div class="team-card${p.pending ? ' team-pending' : ''}" data-team-name="${esc((p.name + ' ' + p.email + ' ' + p.title + ' ' + p.team).toLowerCase())}">
      ${teamAvatar(p, 72)}
      <div class="team-name" translate="no">${esc(p.name)}</div>
      <span class="team-role ${TEAM_ROLE_CLASS[p.role] || 'role-readonly'}">${p.pending ? '<span>Pending invite</span> · ' : ''}<span>${role}</span></span>
      <div class="team-title" translate="no">${esc(p.title || '—')}</div>
      <div class="team-team" translate="no">${esc(p.team || '')}</div>
      <div class="team-email" translate="no">${esc(p.email)}</div>
    </div>`;
  }

  async function buildTeamMembers(ws) {
    const myMail = String(firebaseAuth?.currentUser?.email || state.user?.email || '').trim().toLowerCase();
    let profiles = {};
    try {
      const snap = await profilesRef(ws.id).get();
      snap.forEach(d => { profiles[d.id] = d.data(); });
    } catch (err) { console.warn('Profil anggota tidak dapat dibaca:', err.message || err); }
    const order = { 'Creator': 0, 'Editor': 1, 'Commenter': 2, 'Read only': 3 };
    // Pemilik workspace selalu Creator, walau tidak tercantum di daftar anggota.
    const owner = String(ws.ownerEmail || '').trim().toLowerCase();
    const raw = (ws.members || []).filter(m => String(m.email).toLowerCase() !== owner);
    if (owner) raw.unshift({ email: owner, role: 'Creator', status: 'active' });
    return raw
      .filter(m => m.status === 'active' || m.status === 'pending')
      .map(m => {
        const email = String(m.email).toLowerCase();
        const own = email === myMail;
        const pr = own ? state.user : (profiles[email] || {});
        return {
          email, role: m.role, pending: m.status === 'pending',
          name: pr.name || email.split('@')[0],
          title: pr.title || '', team: pr.team || '', photo: pr.photo || ''
        };
      })
      .sort((a, b) => (a.pending - b.pending) || ((order[a.role] ?? 9) - (order[b.role] ?? 9)) || a.name.localeCompare(b.name));
  }

  async function openTeamsModal(wsId) {
    const ws = state.workspaces.find(w => w.id === (wsId || state.activeWorkspaceFilter))
      || state.workspaces.find(w => w.id === getActiveBase()?.workspaceId) || state.workspaces[0];
    if (!ws) return showToast('Belum ada workspace.');
    openModal(`<div id="teams-root"><div class="text-xs text-slate-500">Loading team…</div></div>`);
    document.getElementById('modal-content').className = 'bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl max-w-5xl w-full p-6 max-h-[90vh] overflow-y-auto custom-scroll';
    publishMyProfile(ws.id);
    const members = await buildTeamMembers(ws);
    const root = document.getElementById('teams-root');
    if (!root) return;
    root.innerHTML = `
      <div class="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 class="text-xl font-extrabold">Teams</h3>
          <p class="text-xs text-slate-500"><span translate="no">${esc(ws.name)}</span> · <span>${members.filter(m => !m.pending).length} members</span></p>
        </div>
        <div class="flex items-center gap-2">
          ${state.workspaces.length > 1 ? `<select id="teams-ws-select" class="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white">
            ${state.workspaces.map(w => `<option value="${w.id}" ${w.id === ws.id ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}</select>` : ''}
          <input id="teams-search" type="search" placeholder="Search by name" class="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white w-48">
          <button type="button" data-action="close-modal" class="px-2 py-1 rounded-lg hover:bg-slate-100 cursor-pointer" aria-label="Close">✕</button>
        </div>
      </div>
      <div class="team-grid">${members.map(teamCardHtml).join('')}</div>`;
  }

  document.addEventListener('input', (e) => {
    if (e.target?.id !== 'teams-search') return;
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('.team-card').forEach(c => c.classList.toggle('hidden', !!q && !c.dataset.teamName.includes(q)));
  });
  document.addEventListener('change', (e) => {
    if (e.target?.id === 'teams-ws-select') openTeamsModal(e.target.value);
  });

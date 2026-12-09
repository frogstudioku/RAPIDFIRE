/* Multi-workspace, undangan, dan 4 peran izin. */
'use strict';

  // =======================================================================
  // 5. MULTI-WORKSPACE INVITE & 4 ROLE PERMISSIONS (CREATOR, EDITOR, COMMENTER, READ ONLY)
  // =======================================================================
  function openWorkspaceInviteModal(preselectedWsId = null) {
    const targetWs = state.workspaces.find(w => w.id === (preselectedWsId || state.activeWorkspaceFilter))
      || state.workspaces.find(w => w.id === getActiveBase()?.workspaceId)
      || state.workspaces[0];
    const currentRole = getCurrentUserRole(targetWs);
    const isCreator = canConfigureBase(currentRole);

    openModal(`
      <div class="space-y-4">
        <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <span class="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#166ee1] text-[10px] font-bold uppercase">Workspace Access &amp; Roles</span>
            <h3 class="text-base font-bold text-slate-950 mt-1">Undang Anggota ke Workspace</h3>
            <p class="text-xs text-slate-500">Masukkan email user dan pilih level role sesuai kebutuhan akses.</p>
          </div>
          <button type="button" data-action="close-modal" class="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Pilih Workspace</label>
            <select id="invite-ws-select" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white">
              ${state.workspaces.map(w => `<option value="${w.id}" ${w.id === targetWs.id ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Email User yang Diundang</label>
            <input id="invite-user-email" type="email" placeholder="rekan.tim@perusahaan.com" ${isCreator ? '' : 'disabled'} class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white disabled:bg-slate-100">
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 mb-2">Pilih Role Akses</label>
          <input type="hidden" id="invite-selected-role" value="Editor">
          <div id="invite-role-cards" class="space-y-2">
            ${WORKSPACE_ROLES.map((r, idx) => {
              const selected = idx === 1; // Default Editor seperti tanda centang di gambar
              return `
                <button type="button" data-action="select-invite-role" data-role="${r.id}" class="invite-role-card w-full text-left p-3 rounded-xl border transition flex items-start justify-between gap-3 cursor-pointer ${selected ? 'border-slate-900 bg-slate-900 text-white shadow-xs' : 'border-slate-200 bg-white text-slate-900 hover:bg-slate-50'}">
                  <div>
                    <div class="text-xs font-bold">${esc(r.title)}</div>
                    <div class="text-[11px] leading-snug mt-0.5 ${selected ? 'text-slate-300' : 'text-slate-500'}">${esc(r.desc)}</div>
                  </div>
                  <span class="role-check-mark text-sm font-bold ${selected ? 'opacity-100' : 'opacity-0'}">✓</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="flex items-center justify-between pt-2">
          <span class="text-[11px] text-slate-500">Role aktif Anda: <strong class="text-slate-800">${esc(currentRole)}</strong></span>
          <button type="button" data-action="confirm-invite-member" ${isCreator ? '' : 'disabled'} class="px-4 py-2 rounded-xl bg-[#166ee1] hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer">
            Kirim Undangan
          </button>
        </div>

        <div class="border-t border-slate-100 pt-3 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-slate-800">Anggota &amp; Simulasi Uji Akses (${esc(targetWs.name)})</span>
            ${state.user?.email !== targetWs.ownerEmail ? `
              <button type="button" data-action="switch-sim-user" data-email="${esc(targetWs.ownerEmail)}" data-name="Ari Fitriansyah" class="text-[11px] font-bold text-[#166ee1] hover:underline cursor-pointer">
                ↩ Kembali ke Pemilik (Creator)
              </button>
            ` : ''}
          </div>
          <div class="space-y-1.5 max-h-40 overflow-y-auto">
            <div class="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span class="font-bold text-slate-900">${esc(targetWs.ownerEmail)}</span>
                <span class="ml-1.5 px-2 py-0.5 rounded-full bg-blue-100 text-[#166ee1] text-[10px] font-bold">Creator (Owner)</span>
              </div>
              <button type="button" data-action="switch-sim-user" data-email="${esc(targetWs.ownerEmail)}" data-name="Ari Fitriansyah" class="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold cursor-pointer">Uji Akses ↗</button>
            </div>
            ${(targetWs.members || []).map(m => `
              <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs">
                <div class="min-w-0">
                  <div class="font-semibold text-slate-900 truncate">${esc(m.email)}</div>
                  <div class="text-[10px] text-slate-400">Diundang ${esc(m.invitedAt || 'Hari ini')}</div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <select data-action="change-member-role" data-ws-id="${targetWs.id}" data-email="${esc(m.email)}" ${isCreator ? '' : 'disabled'} class="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold">
                    ${WORKSPACE_ROLES.map(r => `<option value="${r.id}" ${m.role === r.id ? 'selected' : ''}>${r.title}</option>`).join('')}
                  </select>
                  <button type="button" data-action="switch-sim-user" data-email="${esc(m.email)}" class="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-[#166ee1] text-white text-[11px] font-semibold cursor-pointer">Uji Akses ↗</button>
                  ${isCreator ? `<button type="button" data-action="remove-member" data-ws-id="${targetWs.id}" data-email="${esc(m.email)}" class="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer" title="Hapus akses">✕</button>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `);
  }

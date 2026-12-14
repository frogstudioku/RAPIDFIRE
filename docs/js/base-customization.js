/* Kustomisasi base (warna, ikon) dan penghapusan khusus Creator. */
'use strict';

  // =======================================================================
  // 6. BASE CUSTOMIZATION (50 COLORS, 50 ICONS) & CREATOR-ONLY DELETE WITH CONFIRMATION POPUP
  // =======================================================================
  function buildBaseAppearancePickerHtml(selectedColor, selectedIcon, baseNamePreview = 'BASE') {
    const activeHex = resolveBaseHex(selectedColor);
    const activeIcon = selectedIcon || 'initials';
    return `
      <div class="space-y-3">
        <div class="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div id="picker-preview-badge" style="background-color:${activeHex};" class="w-11 h-11 rounded-xl text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
            ${renderBaseIconGraphic({ name: baseNamePreview, icon: activeIcon }, 'w-5 h-5')}
          </div>
          <div>
            <div class="text-xs font-bold text-slate-900">Pratinjau Ikon &amp; Warna Base</div>
            <div class="text-[11px] text-slate-500">Pilih dari 50 warna &amp; 50 ikon di bawah ini</div>
          </div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="text-xs font-semibold text-slate-700">Pilih Warna (50 Pilihan)</label>
            <span id="picker-color-label" class="text-[11px] font-mono text-slate-500">${esc(activeHex)}</span>
          </div>
          <div class="grid grid-cols-10 gap-1.5 p-2.5 rounded-xl border border-slate-200 bg-white max-h-32 overflow-y-auto custom-scroll">
            ${BASE_COLORS_50.map(c => {
              const isSel = c.hex.toLowerCase() === activeHex.toLowerCase();
              return `<button type="button" data-action="pick-base-color" data-hex="${c.hex}" title="${esc(c.name)}" style="background-color:${c.hex};" class="w-6 h-6 rounded-lg cursor-pointer transition hover:scale-110 ${isSel ? 'ring-2 ring-offset-2 ring-slate-950 scale-110' : ''}"></button>`;
            }).join('')}
          </div>
          <input type="hidden" id="picker-selected-color" value="${esc(activeHex)}">
        </div>

        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="text-xs font-semibold text-slate-700">Pilih Ikon (50 Pilihan)</label>
            <span id="picker-icon-label" class="text-[11px] text-slate-500">${esc(BASE_ICONS_50.find(i => i.id === activeIcon)?.name || 'Inisial Nama')}</span>
          </div>
          <div class="grid grid-cols-10 gap-1.5 p-2.5 rounded-xl border border-slate-200 bg-white max-h-36 overflow-y-auto custom-scroll">
            ${BASE_ICONS_50.map(ic => {
              const isSel = ic.id === activeIcon;
              return `<button type="button" data-action="pick-base-icon" data-icon-id="${ic.id}" data-icon-name="${esc(ic.name)}" title="${esc(ic.name)}" class="h-8 rounded-lg border flex items-center justify-center text-xs font-bold cursor-pointer transition ${isSel ? 'border-[#166ee1] bg-blue-50 text-[#166ee1] ring-1 ring-[#166ee1]' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}">
                ${ic.id === 'initials' ? 'AB' : `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">${ic.path}</svg>`}
              </button>`;
            }).join('')}
          </div>
          <input type="hidden" id="picker-selected-icon" value="${esc(activeIcon)}">
        </div>
      </div>
    `;
  }

  function openCustomizeBaseModal(baseId) {
    const base = state.bases.find(b => b.id === baseId) || getActiveBase();
    if (!base) return;
    const ws = getWorkspaceForBase(base);
    const role = getCurrentUserRole(ws);
    const isCreator = canConfigureBase(role);          // Creator: nama, ikon, warna, hapus
    const canAppearance = canCustomizeBase(role);      // Creator & Editor: ikon + warna saja

    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-slate-950">Pengaturan Base: Ubah Ikon, Warna &amp; Hapus</h3>
            <p class="text-[11px] text-slate-500">Workspace: ${esc(ws?.name || '')} · Role Anda: <strong>${esc(role)}</strong></p>
          </div>
          <button type="button" data-action="close-modal" class="text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
        </div>

        ${isCreator ? `<div>
          <label class="block text-xs font-semibold mb-1">Nama Base</label>
          <input id="edit-base-name-inp" type="text" value="${esc(base.name)}" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm">
        </div>` : ''}

        ${buildBaseAppearancePickerHtml(base.color, base.icon || 'initials', base.name)}

        <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
          ${isCreator ? `
            <button type="button" data-action="prompt-delete-base" data-base-id="${base.id}" class="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer">
              🗑 Hapus Base Ini
            </button>
          ` : `
            <span class="text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200">
              ${canAppearance ? 'Nama dan penghapusan Base hanya dapat diubah oleh <strong>Creator</strong>.' : 'Hanya role <strong>Creator</strong> dan <strong>Editor</strong> yang dapat mengubah ikon & warna Base.'}
            </span>
          `}

          <div class="flex gap-2">
            <button type="button" data-action="close-modal" class="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer">Batal</button>
            <button type="button" data-action="save-customize-base" data-base-id="${base.id}" ${canAppearance ? '' : 'disabled'} class="px-4 py-2 rounded-xl bg-[#166ee1] hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer">Simpan Perubahan</button>
          </div>
        </div>
      </div>
    `);
  }

  function openDeleteBaseConfirmModal(baseId) {
    const base = state.bases.find(b => b.id === baseId);
    if (!base) return;
    const ws = getWorkspaceForBase(base);
    const role = getCurrentUserRole(ws);
    if (!canConfigureBase(role)) {
      return showToast('Akses ditolak: Hanya role Creator yang dapat menghapus Base.');
    }
    pendingDeleteBaseId = base.id;

    openModal(`
      <div class="space-y-4">
        <div class="flex items-start gap-3">
          <div class="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-bold shrink-0">!</div>
          <div>
            <h3 class="text-base font-extrabold text-slate-950">Apakah Anda ingin hapus base ini?</h3>
            <p class="text-xs text-slate-600 mt-1 leading-relaxed">
              Base <strong class="text-slate-900">"${esc(base.name)}"</strong> beserta seluruh tabel dan baris datanya akan dihapus secara permanen.
            </p>
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button type="button" data-action="close-modal" class="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold cursor-pointer">Batal</button>
          <button type="button" data-action="confirm-delete-base" data-base-id="${base.id}" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer">Ya, Hapus Base</button>
        </div>
      </div>
    `);
  }

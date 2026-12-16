/* Profil pengguna: nama lengkap, jabatan, tim, dan foto profil. */
'use strict';

  const PROFILE_PHOTO_SIZE = 160;      // foto diperkecil & dipotong persegi agar ringan disimpan
  let profilePhotoDraft;               // undefined = tidak berubah, '' = hapus, 'data:...' = foto baru

  function userInitials(name) {
    return String(name || 'U').split(/\s+/).filter(Boolean).map(x => x[0]).join('').slice(0, 2).toUpperCase();
  }

  // Terapkan nama/jabatan/foto ke tombol pengguna dan menu dropdown.
  function renderUserChip() {
    const u = state.user || {};
    const chip = document.getElementById('home-user-initials');
    if (chip) {
      chip.textContent = u.photo ? '' : (u.initials || userInitials(u.name));
      chip.style.backgroundImage = u.photo ? `url("${u.photo}")` : '';
      chip.style.backgroundSize = 'cover';
      chip.style.backgroundPosition = 'center';
    }
    // Avatar & menu profil di rail samping editor base
    const av = document.getElementById('base-user-avatar');
    if (av) {
      av.textContent = u.photo ? '' : (u.initials || userInitials(u.name));
      av.style.backgroundImage = u.photo ? `url("${u.photo}")` : '';
      av.style.backgroundSize = 'cover'; av.style.backgroundPosition = 'center';
      av.title = (u.name || '') + (u.email ? ' · ' + u.email : '');
    }
    const bn = document.getElementById('base-dropdown-name'), be = document.getElementById('base-dropdown-email'), br = document.getElementById('base-dropdown-role');
    if (bn) bn.textContent = u.name || '';
    if (be) be.textContent = u.email || '';
    if (br) { const l = [u.title, u.team].filter(Boolean).join(' · '); br.textContent = l; br.classList.toggle('hidden', !l); }
    const sub = document.getElementById('dropdown-user-role');
    if (sub) {
      const line = [u.title, u.team].filter(Boolean).join(' · ');
      sub.textContent = line;
      sub.classList.toggle('hidden', !line);
    }
  }

  function profileAvatarHtml(u, size) {
    const st = `width:${size}px;height:${size}px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:${Math.round(size / 3)}px;background:#166ee1 center/cover no-repeat;` +
      (u.photo ? `background-image:url('${u.photo}');` : '');
    return `<div id="profile-avatar-preview" style="${st}">${u.photo ? '' : esc(u.initials || userInitials(u.name))}</div>`;
  }

  function openProfileModal() {
    const u = state.user || {};
    profilePhotoDraft = undefined;
    openModal(`
      <div class="flex items-start justify-between mb-4">
        <h3 class="text-lg font-bold">Edit profile</h3>
        <button type="button" data-action="close-modal" class="px-2 py-1 rounded-lg hover:bg-slate-100 cursor-pointer" aria-label="Close">✕</button>
      </div>
      <div class="flex items-center gap-4 mb-5">
        ${profileAvatarHtml(u, 72)}
        <div class="flex flex-col gap-1.5">
          <div class="flex gap-2">
            <button type="button" data-action="profile-photo-pick" class="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer">Change photo</button>
            <button type="button" data-action="profile-photo-remove" class="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-500 cursor-pointer">Remove photo</button>
          </div>
          <span class="text-[11px] text-slate-500">JPG or PNG, cropped to a square.</span>
        </div>
        <input id="profile-photo-input" type="file" accept="image/*" class="hidden">
      </div>
      <div class="space-y-3 text-xs">
        <label class="block"><span class="font-semibold">Full name</span>
          <input id="profile-name" type="text" maxlength="60" value="${esc(u.name || '')}" placeholder="e.g. James Carter" class="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-transparent"></label>
        <label class="block"><span class="font-semibold">Job title</span>
          <input id="profile-title" type="text" maxlength="60" value="${esc(u.title || '')}" placeholder="e.g. Graphic Designer" class="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-transparent"></label>
        <label class="block"><span class="font-semibold">Team name</span>
          <input id="profile-team" type="text" maxlength="60" value="${esc(u.team || '')}" placeholder="e.g. Creative" class="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-transparent"></label>
        <div class="text-slate-500">Email: ${esc(u.email || '')}</div>
      </div>
      <div class="flex justify-end gap-2 mt-5">
        <button type="button" data-action="close-modal" class="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer">Cancel</button>
        <button type="button" data-action="save-profile" class="px-4 py-2 rounded-lg bg-[#166ee1] hover:bg-[#1259b8] text-white text-xs font-bold cursor-pointer">Save</button>
      </div>`);
  }

  function setProfilePreview(photo) {
    const el = document.getElementById('profile-avatar-preview');
    if (!el) return;
    const name = document.getElementById('profile-name')?.value || state.user.name;
    el.style.backgroundImage = photo ? `url("${photo}")` : '';
    el.textContent = photo ? '' : userInitials(name);
  }

  function resizeProfileImage(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type)) return reject(new Error('File harus berupa gambar.'));
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const S = PROFILE_PHOTO_SIZE, side = Math.min(img.width, img.height);
        const c = document.createElement('canvas'); c.width = c.height = S;
        c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Gambar tidak dapat dibaca.')); };
      img.src = url;
    });
  }

  document.addEventListener('change', async (e) => {
    if (e.target?.id !== 'profile-photo-input') return;
    try {
      profilePhotoDraft = await resizeProfileImage(e.target.files[0]);
      setProfilePreview(profilePhotoDraft);
    } catch (err) { showToast(err.message); }
  });

  async function saveProfile() {
    const name = (document.getElementById('profile-name')?.value || '').trim().replace(/\s+/g, ' ');
    if (!name) return showToast('Full name is required.');
    const u = state.user;
    u.name = name;
    u.initials = userInitials(name);
    u.title = (document.getElementById('profile-title')?.value || '').trim();
    u.team = (document.getElementById('profile-team')?.value || '').trim();
    if (profilePhotoDraft !== undefined) u.photo = profilePhotoDraft;
    const cu = firebaseAuth?.currentUser;
    if (cu && cu.displayName !== name) { try { await cu.updateProfile({ displayName: name }); } catch (err) { console.warn(err); } }
    saveState();
    publishMyProfile();
    closeModal();
    renderUserChip();
    if (typeof renderHomeDashboard === 'function') renderHomeDashboard();
    showToast('Profile updated');
  }

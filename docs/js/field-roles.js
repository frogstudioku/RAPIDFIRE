/* Peran kolom (role): dasar analisa otomatis. Default dari TIPE kolom, bukan dari nama kolom.
   Koreksi manual disimpan pada field itu sendiri (per tabel, di dalam dokumen base di Firestore). */
'use strict';

  // Urutan = urutan tampil di dropdown "Peran Kolom".
  const FIELD_ROLES = [
    { id: 'metric_money',  label: 'Money (Rp)',       hint: 'Uang: total, tren, rata-rata' },
    { id: 'metric_number', label: 'Number (metric)',  hint: 'Angka umum: target, realisasi, jumlah' },
    { id: 'person',        label: 'Person',           hint: 'Orang / PIC / pemilik' },
    { id: 'date',          label: 'Date',             hint: 'Tanggal / tenggat / waktu' },
    { id: 'status',        label: 'Status',           hint: 'Tahapan / selesai-belum' },
    { id: 'score',         label: 'Score',            hint: 'Skor / nilai / rating' },
    { id: 'relation',      label: 'Relation',         hint: 'Terhubung ke tabel lain' },
    { id: 'category',      label: 'Category',         hint: 'Pengelompokan / label' },
    { id: 'general',       label: 'General',          hint: 'Tidak dianalisa' }
  ];

  // Pemetaan default: tipe kolom aplikasi -> role.
  const ROLE_BY_TYPE = {
    currency: 'metric_money',
    number: 'metric_number',
    percent: 'metric_number',
    collaborator: 'person',
    date: 'date',
    created_time: 'date',
    modified_time: 'date',
    checkbox: 'status',
    rating: 'score',
    link: 'relation',
    text: 'category',
    select: 'category',
    multiselect: 'category'
    // longtext, formula, attachment, email, phone, url, button, barcode -> general
  };

  function defaultRoleForType(type) { return ROLE_BY_TYPE[type] || 'general'; }

  // Role efektif sebuah kolom: koreksi manual jika ada, selain itu otomatis dari tipe.
  function getFieldRole(f) {
    if (f && f.roleManual && FIELD_ROLES.some(r => r.id === f.role)) return f.role;
    return defaultRoleForType(f && f.type);
  }
  function roleLabel(id) { const r = FIELD_ROLES.find(x => x.id === id); return r ? r.label : id; }

  // Simpan role pada field: manualValue '' = otomatis.
  function stampFieldRole(f, manualValue) {
    if (manualValue && FIELD_ROLES.some(r => r.id === manualValue)) { f.role = manualValue; f.roleManual = true; }
    else { f.role = defaultRoleForType(f.type); delete f.roleManual; }
  }

  function roleSelectHtml(field, curType, canChange) {
    const manual = field && field.roleManual ? field.role : '';
    return `
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <label class="block text-xs font-semibold" for="field-modal-role">Column role</label>
            <p class="text-[11px] text-slate-500">Used by automatic analytics. Auto follows the column type.</p>
          </div>
          <select id="field-modal-role" ${canChange ? '' : 'disabled'} class="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white shrink-0">
            <option value="" ${manual ? '' : 'selected'}>Auto</option>
            ${FIELD_ROLES.map(r => `<option value="${r.id}" ${r.id === manual ? 'selected' : ''}>${esc(r.label)}</option>`).join('')}
          </select>
        </div>
        <div id="field-role-auto" class="mt-1.5 text-[11px] text-slate-500">Auto detected: <strong>${esc(roleLabel(defaultRoleForType(curType)))}</strong></div>
      </div>`;
  }

  document.addEventListener('change', (e) => {
    if (e.target.id !== 'field-modal-type') return;
    const el = document.getElementById('field-role-auto');
    if (el) el.innerHTML = `Auto detected: <strong>${esc(roleLabel(defaultRoleForType(e.target.value)))}</strong>`;
  });

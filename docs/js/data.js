/* Katalog warna/ikon, tipe kolom, peran workspace, dan data contoh (DEFAULT_DATA). */
'use strict';

  // =======================================================================
  // 1. 50 COLORS & 50 ICONS CATALOG FOR BASE CUSTOMIZATION
  // =======================================================================
  const BASE_COLORS_50 = [
    { id: 'c01', name: 'Firetable Blue', hex: '#166ee1' }, { id: 'c02', name: 'Royal Cobalt', hex: '#1d4ed8' },
    { id: 'c03', name: 'Midnight Navy', hex: '#1e3a8a' }, { id: 'c04', name: 'Sky Azure', hex: '#0284c7' },
    { id: 'c05', name: 'Cerulean Blue', hex: '#0ea5e9' }, { id: 'c06', name: 'Electric Cyan', hex: '#06b6d4' },
    { id: 'c07', name: 'Deep Teal', hex: '#0f766e' }, { id: 'c08', name: 'Oceanic Teal', hex: '#0d9488' },
    { id: 'c09', name: 'Emerald Green', hex: '#059669' }, { id: 'c10', name: 'Forest Pine', hex: '#047857' },
    { id: 'c11', name: 'Jade Mint', hex: '#10b981' }, { id: 'c12', name: 'Spring Leaf', hex: '#16a34a' },
    { id: 'c13', name: 'Botanical Green', hex: '#15803d' }, { id: 'c14', name: 'Lime Zest', hex: '#65a30d' },
    { id: 'c15', name: 'Olive Moss', hex: '#4d7c0f' }, { id: 'c16', name: 'Sunflower Yellow', hex: '#ca8a04' },
    { id: 'c17', name: 'Marigold Gold', hex: '#eab308' }, { id: 'c18', name: 'Amber Honey', hex: '#d97706' },
    { id: 'c19', name: 'Warm Ochre', hex: '#b45309' }, { id: 'c20', name: 'Firetable Flame', hex: '#f23805' },
    { id: 'c21', name: 'Tangerine Orange', hex: '#ea580c' }, { id: 'c22', name: 'Sunset Coral', hex: '#f97316' },
    { id: 'c23', name: 'Terracotta Rust', hex: '#c2410c' }, { id: 'c24', name: 'Crimson Red', hex: '#dc2626' },
    { id: 'c25', name: 'Scarlet Ruby', hex: '#e11d48' }, { id: 'c26', name: 'Garnet Wine', hex: '#9f1239' },
    { id: 'c27', name: 'Burgundy Maroon', hex: '#881337' }, { id: 'c28', name: 'Rose Petal', hex: '#f43f5e' },
    { id: 'c29', name: 'Flamingo Pink', hex: '#ec4899' }, { id: 'c30', name: 'Magenta Berry', hex: '#db2777' },
    { id: 'c31', name: 'Hot Fuchsia', hex: '#c026d3' }, { id: 'c32', name: 'Orchid Bloom', hex: '#d946ef' },
    { id: 'c33', name: 'Royal Purple', hex: '#7c3aed' }, { id: 'c34', name: 'Amethyst Violet', hex: '#8b5cf6' },
    { id: 'c35', name: 'Deep Plum', hex: '#581c87' }, { id: 'c36', name: 'Indigo Iris', hex: '#4f46e5' },
    { id: 'c37', name: 'Electric Indigo', hex: '#4338ca' }, { id: 'c38', name: 'Twilight Periwinkle', hex: '#6366f1' },
    { id: 'c39', name: 'Slate Graphite', hex: '#334155' }, { id: 'c40', name: 'Obsidian Charcoal', hex: '#1e293b' },
    { id: 'c41', name: 'Jet Carbon', hex: '#18181b' }, { id: 'c42', name: 'Steel Blue-Gray', hex: '#475569' },
    { id: 'c43', name: 'Cool Pewter', hex: '#64748b' }, { id: 'c44', name: 'Warm Stone', hex: '#57534e' },
    { id: 'c45', name: 'Espresso Bronze', hex: '#78350f' }, { id: 'c46', name: 'Cinnamon Bark', hex: '#92400e' },
    { id: 'c47', name: 'Copper Clay', hex: '#9a3412' }, { id: 'c48', name: 'Turquoise Lagoon', hex: '#0891b2' },
    { id: 'c49', name: 'Peacock Blue', hex: '#0369a1' }, { id: 'c50', name: 'Emerald Lagoon', hex: '#065f46' }
  ];

  const LEGACY_CLASS_TO_HEX = {
    'bg-emerald-600': '#059669',
    'bg-[#166ee1]': '#166ee1',
    'bg-orange-600': '#ea580c',
    'bg-purple-600': '#7c3aed',
    'bg-amber-600': '#d97706'
  };

  function resolveBaseHex(colorVal) {
    if (!colorVal) return '#166ee1';
    if (colorVal.startsWith('#')) return colorVal;
    return LEGACY_CLASS_TO_HEX[colorVal] || '#166ee1';
  }

  const BASE_ICONS_50 = [
    { id: 'initials', name: 'Inisial Nama', path: '' },
    { id: 'grid', name: 'Grid Table', path: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>' },
    { id: 'flame', name: 'Fire Flame', path: '<path d="M12 2c2 4-1 6-3 9-2 3-1 7 3 9-2-3-2-6 0-8 1-1 2-2 3-3-1 2 0 4 1 5 2 2 2 4 1 6 3-1 5-4 4-8-1-4-4-7-9-10z"/>' },
    { id: 'rocket', name: 'Rocket Launch', path: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 00-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 012-3.95A12.88 12.88 0 0122 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 01-4 2z"/>' },
    { id: 'bag', name: 'Ecommerce Bag', path: '<path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 01-8 0"/>' },
    { id: 'cart', name: 'Shopping Cart', path: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>' },
    { id: 'chart', name: 'Bar Analytics', path: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>' },
    { id: 'trend', name: 'Growth Trend', path: '<path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>' },
    { id: 'pie', name: 'Pie Chart', path: '<path d="M21.21 15.89A10 10 0 118 2.83"/><path d="M22 12A10 10 0 0012 2v10z"/>' },
    { id: 'folder', name: 'Project Folder', path: '<path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/>' },
    { id: 'briefcase', name: 'Briefcase', path: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/>' },
    { id: 'calendar', name: 'Schedule', path: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>' },
    { id: 'check', name: 'Task Check', path: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>' },
    { id: 'layers', name: 'Stacked Layers', path: '<path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>' },
    { id: 'database', name: 'Database', path: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>' },
    { id: 'sparkles', name: 'AI Sparkles', path: '<path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6l2.1 2.1m0-12.8l-2.1 2.1M7.7 16.3l-2.1 2.1"/>' },
    { id: 'bolt', name: 'Lightning Bolt', path: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>' },
    { id: 'star', name: 'Star', path: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>' },
    { id: 'heart', name: 'Heart', path: '<path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>' },
    { id: 'trophy', name: 'Trophy', path: '<path d="M6 9H4.5a2.5 2.5 0 010-5H6M18 9h1.5a2.5 2.5 0 000-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0012 0V2z"/>' },
    { id: 'crown', name: 'Crown', path: '<path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>' },
    { id: 'diamond', name: 'Diamond', path: '<path d="M6 3h12l4 6-10 13L2 9z"/><path d="M2 9h20"/>' },
    { id: 'target', name: 'Target Goal', path: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>' },
    { id: 'flag', name: 'Milestone Flag', path: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>' },
    { id: 'tag', name: 'Promo Tag', path: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><circle cx="7" cy="7" r="1"/>' },
    { id: 'ticket', name: 'Ticket', path: '<path d="M2 9a3 3 0 010 6v2a2 2 0 002 2h16a2 2 0 002-2v-2a3 3 0 010-6V7a2 2 0 00-2-2H4a2 2 0 00-2 2z"/><path d="M13 5v2M13 17v2M13 11v2"/>' },
    { id: 'megaphone', name: 'Campaign', path: '<path d="M3 11l18-5v12L3 13v-2z"/><path d="M11.6 16.8a3 3 0 11-5.8-1.6"/>' },
    { id: 'users', name: 'Team Users', path: '<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>' },
    { id: 'globe', name: 'Global Web', path: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>' },
    { id: 'compass', name: 'Compass', path: '<circle cx="12" cy="12" r="10"/><path d="M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z"/>' },
    { id: 'map', name: 'Location Pin', path: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>' },
    { id: 'box', name: 'Package Box', path: '<path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12"/>' },
    { id: 'truck', name: 'Logistics Truck', path: '<rect x="1" y="3" width="15" height="13"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>' },
    { id: 'wallet', name: 'Finance Wallet', path: '<path d="M20 12V8H6a2 2 0 01-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/><path d="M18 12a2 2 0 000 4h4v-4z"/>' },
    { id: 'coins', name: 'Currency', path: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5a2.5 2.5 0 00-5 0c0 2.5 5 2 5 4.5a2.5 2.5 0 01-5 0M12 6v12"/>' },
    { id: 'palette', name: 'Creative Art', path: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 011.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>' },
    { id: 'pen', name: 'Design Pen', path: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/>' },
    { id: 'camera', name: 'Camera Studio', path: '<path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/>' },
    { id: 'video', name: 'Video Media', path: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="M22 8l-6 4 6 4V8z"/>' },
    { id: 'music', name: 'Audio Music', path: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>' },
    { id: 'book', name: 'Knowledge Book', path: '<path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/>' },
    { id: 'grad', name: 'Academy', path: '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>' },
    { id: 'code', name: 'Code Dev', path: '<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>' },
    { id: 'cpu', name: 'System Chip', path: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/>' },
    { id: 'cloud', name: 'Cloud Sync', path: '<path d="M18 10h-1.26A8 8 0 109 20h9a5 5 0 000-10z"/>' },
    { id: 'shield', name: 'Security Shield', path: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' },
    { id: 'lock', name: 'Vault Lock', path: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>' },
    { id: 'gear', name: 'Operations', path: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>' },
    { id: 'sun', name: 'Sun Energy', path: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>' },
    { id: 'coffee', name: 'Studio Lounge', path: '<path d="M18 8h1a4 4 0 010 8h-1"/><path d="M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8z"/><path d="M6 1v3M10 1v3M14 1v3"/>' }
  ];

  // =======================================================================
  // 2. 21 FIELD TYPES & ROLE PERMISSIONS CATALOG
  // =======================================================================
  const WORKSPACE_ROLES = [
    {
      id: 'Creator',
      title: 'Creator',
      desc: 'Can fully configure this base, including automations and interfaces'
    },
    {
      id: 'Editor',
      title: 'Editor',
      desc: "Can add, edit, and delete records and views but can't configure base or interfaces"
    },
    {
      id: 'Commenter',
      title: 'Commenter',
      desc: 'Can view and leave comments in the base and interfaces'
    },
    {
      id: 'Read only',
      title: 'Read only',
      desc: 'Can only view records'
    }
  ];

  const FIELD_TYPES = [
    { value: 'text', label: 'Single line text', group: 'Teks & Pilihan' },
    { value: 'longtext', label: 'Long text', group: 'Teks & Pilihan' },
    { value: 'select', label: 'Single select', group: 'Teks & Pilihan' },
    { value: 'multiselect', label: 'Multiple select', group: 'Teks & Pilihan' },
    { value: 'collaborator', label: 'Collaborator', group: 'Teks & Pilihan' },
    { value: 'number', label: 'Number', group: 'Angka & Rumus' },
    { value: 'currency', label: 'Mata Uang / Currency (Rp)', group: 'Angka & Rumus' },
    { value: 'percent', label: 'Percent (%)', group: 'Angka & Rumus' },
    { value: 'formula', label: 'Rumus / Formula (Hitung Otomatis)', group: 'Angka & Rumus' },
    { value: 'attachment', label: 'Lampiran / File (Foto, PDF, Video)', group: 'Media & Relasi' },
    { value: 'link', label: 'Tautan / Link ke Tabel Lain', group: 'Media & Relasi' },
    { value: 'date', label: 'Date (Tanggal)', group: 'Waktu & Kontak' },
    { value: 'email', label: 'Email (Buka Gmail)', group: 'Waktu & Kontak' },
    { value: 'phone', label: 'Telepon / WhatsApp (Klik Buka WA)', group: 'Waktu & Kontak' },
    { value: 'url', label: 'URL / Tautan Web', group: 'Waktu & Kontak' },
    { value: 'created_time', label: 'Dibuat Pada (Created Time)', group: 'Otomasi & Perangkat' },
    { value: 'modified_time', label: 'Diubah Pada (Last Modified)', group: 'Otomasi & Perangkat' },
    { value: 'button', label: 'Tombol / Button (Aksi Cepat)', group: 'Otomasi & Perangkat' },
    { value: 'barcode', label: 'Kode Batang / Barcode (Scan Kamera)', group: 'Otomasi & Perangkat' },
    { value: 'checkbox', label: 'Checkbox (Centang)', group: 'Otomasi & Perangkat' },
    { value: 'rating', label: 'Rating (1–5 Bintang)', group: 'Otomasi & Perangkat' }
  ];

  const PILL_COLORS = [
    'bg-slate-200 text-slate-800',
    'bg-amber-200 text-amber-900',
    'bg-blue-200 text-blue-900',
    'bg-emerald-200 text-emerald-900',
    'bg-purple-200 text-purple-900',
    'bg-rose-200 text-rose-900',
    'bg-orange-500 text-white',
    'bg-green-600 text-white'
  ];

  const COLLABORATORS = ['Ari Fitriansyah', 'Nadia Kusuma', 'Raka Pratama', 'Dimas Saputra', 'Sinta Maharani'];

  const DEFAULT_DATA = {
    isAuthenticated: false,
    user: { name: 'Ari Fitriansyah', email: 'ari@workspace-pro.id', initials: 'AF' },
    darkMode: true,
    rowColorMode: false,
    homeFilter: 'all',
    activeWorkspaceFilter: 'ALL',
    activeBaseId: 'base-ecommerce',
    activeTableId: 'tbl-dec',
    activeViewType: 'grid',
    workspaces: [
      {
        id: 'ws-brand',
        name: 'Global Brand & Ecommerce Ops',
        ownerEmail: 'ari@workspace-pro.id',
        members: [
          { email: 'nadia.kusuma@workspace-pro.id', role: 'Editor', invitedAt: '02/12/2026' },
          { email: 'raka.pratama@workspace-pro.id', role: 'Commenter', invitedAt: '04/12/2026' },
          { email: 'audit.viewer@workspace-pro.id', role: 'Read only', invitedAt: '06/12/2026' }
        ]
      },
      {
        id: 'ws-product',
        name: 'Product & AI Workflows',
        ownerEmail: 'ari@workspace-pro.id',
        members: [
          { email: 'dimas.saputra@workspace-pro.id', role: 'Creator', invitedAt: '05/12/2026' }
        ]
      }
    ],
    bases: [
      {
        id: 'base-ecommerce',
        workspaceId: 'ws-brand',
        name: 'ECOMMERCE-TEMPUR-DAP FAIR 2026',
        color: '#059669',
        icon: 'initials',
        starred: true,
        shared: true,
        googleDriveBackup: {
          enabled: true,
          email: 'ari.drive@gmail.com',
          sheetName: '[Firetable Backup] ECOMMERCE-TEMPUR-DAP FAIR 2026',
          sheetId: '1FtSheet_EcommerceFair2026',
          lastSyncedAt: '08/12/2026 15:10',
          syncCount: 3,
          logs: ['08/12/2026 15:10 — Sinkronisasi awal file Google Sheet (2 tab sheet)']
        },
        tables: [
          {
            id: 'tbl-dec',
            name: 'December',
            hidden: false,
            fields: [
              { id: 'f_title', name: 'Campaign Name', type: 'text', width: 220 },
              { id: 'f_status', name: 'Status', type: 'select', width: 145, options: [
                { label: 'To do', bg: 'bg-slate-200 text-slate-800' },
                { label: 'In progress', bg: 'bg-amber-200 text-amber-900' },
                { label: 'Upload via Ticket', bg: 'bg-blue-200 text-blue-900' },
                { label: 'Done', bg: 'bg-emerald-200 text-emerald-900' }
              ]},
              { id: 'f_pic', name: 'Designed By', type: 'collaborator', width: 170 },
              { id: 'f_brief_long', name: 'Brief', type: 'longtext', width: 230 },
              { id: 'f_budget', name: 'Anggaran (Rp)', type: 'currency', width: 145 },
              { id: 'f_tax', name: 'Total + PPN 11%', type: 'formula', formula: '{Anggaran (Rp)} * 1.11', width: 150 },
              { id: 'f_due', name: 'Due Date', type: 'date', width: 135 },
              { id: 'f_wa', name: 'WhatsApp PIC', type: 'phone', width: 150 },
              { id: 'f_btn', name: 'Aksi Cepat', type: 'button', buttonLabel: 'Chat Pelanggan', buttonAction: 'whatsapp', width: 130 },
              { id: 'f_done', name: 'Approved', type: 'checkbox', width: 95 }
            ],
            records: [
              {
                id: 'r1', _createdAt: '01/12/2026 09:15',
                f_title: 'Poster Campaign 12.12 SERTA',
                f_status: 'Upload via Ticket',
                f_pic: 'Ari Fitriansyah',
                f_brief_long: '03-December-2026 11:48\nGALIH LUHJINGGAN RAHMALIA DEWI\n\nDear Mas Ari,\nMohon dibantu dibuatkan banner campaign 12.12 dengan kriteria berikut:\n- Hero Product: Serta iPedic & Cooling Pillow\n- Tagline: 12.12 Special Sale',
                f_budget: 4500000, f_due: '2026-12-10', f_wa: '081234567890', f_done: true,
                _comments: [{ author: 'Nadia Kusuma', text: 'Aset utama sudah dicek, siap unggah tiket.', time: '03/12/2026 10:20' }]
              },
              {
                id: 'r2', _createdAt: '02/12/2026 11:30',
                f_title: 'Poster Campaign 12.12 Tempur',
                f_status: 'In progress',
                f_pic: 'Nadia Kusuma',
                f_brief_long: '04-December-2026 15:30\nGALIH LUHJINGGAN RAHMALIA DEWI\n\nPromo khusus Tempur Mattress & Pillows periode 12.12.',
                f_budget: 6200000, f_due: '2026-12-06', f_wa: '081298765432', f_done: false,
                _comments: []
              },
              {
                id: 'r3', _createdAt: '03/12/2026 14:20',
                f_title: 'Banner Campaign 12.12 - KINGKOIL',
                f_status: 'To do',
                f_pic: 'Raka Pratama',
                f_brief_long: 'Banner marketplace 1200x628 & 1080x1080 untuk koleksi King Koil.',
                f_budget: 3800000, f_due: '2026-12-14', f_wa: '081311223344', f_done: false,
                _comments: []
              },
              {
                id: 'r4', _createdAt: '04/12/2026 16:05',
                f_title: 'Banner Campaign 12.12 - FLORENCE',
                f_status: 'Done',
                f_pic: 'Ari Fitriansyah',
                f_brief_long: 'Final artwork disetujui tim brand Florence.',
                f_budget: 5100000, f_due: '2026-12-03', f_wa: '081234567890', f_done: true,
                _comments: []
              }
            ]
          },
          {
            id: 'tbl-nov',
            name: 'November',
            hidden: false,
            fields: [
              { id: 'f_title', name: 'Campaign Name', type: 'text', width: 220 },
              { id: 'f_status', name: 'Status', type: 'select', width: 135, options: [
                { label: 'To do', bg: 'bg-slate-200 text-slate-800' },
                { label: 'In progress', bg: 'bg-amber-200 text-amber-900' },
                { label: 'Done', bg: 'bg-emerald-200 text-emerald-900' }
              ]},
              { id: 'f_pic', name: 'Designed By', type: 'collaborator', width: 165 },
              { id: 'f_budget', name: 'Anggaran (Rp)', type: 'currency', width: 145 },
              { id: 'f_due', name: 'Due Date', type: 'date', width: 135 }
            ],
            records: [
              { id: 'rn1', f_title: 'Promo 11.11 Singles Day Sale', f_status: 'Done', f_pic: 'Ari Fitriansyah', f_budget: 7500000, f_due: '2026-11-11', _comments: [] },
              { id: 'rn2', f_title: 'Black Friday Bedding Bundle', f_status: 'Done', f_pic: 'Nadia Kusuma', f_budget: 4200000, f_due: '2026-11-27', _comments: [] }
            ]
          }
        ]
      },
      {
        id: 'base-q4',
        workspaceId: 'ws-product',
        name: 'Q4 Product Launch & Ops',
        color: '#166ee1',
        icon: 'initials',
        starred: true,
        shared: true,
        googleDriveBackup: {
          enabled: false,
          email: '',
          sheetName: '[Firetable Backup] Q4 Product Launch & Ops',
          sheetId: '',
          lastSyncedAt: '',
          syncCount: 0,
          logs: []
        },
        tables: [
          {
            id: 'tbl-q4-main',
            name: 'Tasks & Deliverables',
            hidden: false,
            fields: [
              { id: 'f_title', name: 'Deliverable', type: 'text', width: 240 },
              { id: 'f_status', name: 'Status', type: 'select', width: 135, options: [
                { label: 'To do', bg: 'bg-slate-200 text-slate-800' },
                { label: 'In progress', bg: 'bg-amber-200 text-amber-900' },
                { label: 'Done', bg: 'bg-emerald-200 text-emerald-900' }
              ]},
              { id: 'f_pic', name: 'Assignee', type: 'collaborator', width: 165 },
              { id: 'f_budget', name: 'Budget (Rp)', type: 'currency', width: 145 },
              { id: 'f_due', name: 'Due Date', type: 'date', width: 135 },
              { id: 'f_rating', name: 'Priority', type: 'rating', width: 120 }
            ],
            records: [
              { id: 'rq1', f_title: 'Ari Fitriansyah — Kickoff & Scope Alignment', f_status: 'In progress', f_pic: 'Ari Fitriansyah', f_budget: 12000000, f_due: '2026-12-12', f_rating: 5, _comments: [] },
              { id: 'rq2', f_title: 'Active Campaigns — Core Execution & Review', f_status: 'To do', f_pic: 'Nadia Kusuma', f_budget: 18500000, f_due: '2026-12-19', f_rating: 4, _comments: [] }
            ]
          }
        ]
      }
    ]
  };

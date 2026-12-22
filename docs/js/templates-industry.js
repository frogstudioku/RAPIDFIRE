/* Template industri: divisi 2–16 (kolom + fungsi per kolom). Baris kosong, tanpa data contoh. */
'use strict';

  // Format spesifikasi kolom: 'Nama|tipe|Fungsi|opsi1,opsi2' ; tipe: lihat TYPE_MAP
  const IND_TYPE_MAP = {
    t: 'text', lt: 'longtext', ss: 'select', ms: 'multiselect', co: 'collaborator', d: 'date',
    ct: 'created_time', mt: 'modified_time', an: 'text', n: 'number', cur: 'currency', pct: 'percent',
    f: 'formula', cb: 'checkbox', rt: 'rating', em: 'email', ph: 'phone', url: 'url', att: 'attachment'
  };
  const IND_WIDTH = { t: 190, lt: 240, ss: 150, ms: 190, co: 160, d: 140, ct: 160, mt: 170, an: 130, n: 120, cur: 150, pct: 120, f: 150, cb: 100, rt: 130, em: 190, ph: 160, url: 200, att: 180 };
  const IND_TONES = ['bg-blue-200 text-blue-900', 'bg-emerald-200 text-emerald-900', 'bg-amber-200 text-amber-900', 'bg-purple-200 text-purple-900', 'bg-rose-200 text-rose-900', 'bg-slate-200 text-slate-800', 'bg-orange-500 text-white', 'bg-green-600 text-white'];

  const INDUSTRY_TEMPLATES = [
    { id: 'tpl-sales', badge: 'Sales', name: 'Sales Pipeline Management', tableName: 'Sales Management', color: '#16a34a', icon: 'target',
      desc: 'Lead, nilai deal, tahapan pipeline, jadwal follow-up & peluang closing.', idPrefix: 'LD',
      cols: [
        'Lead Name|t|Nama calon pelanggan', 'Lead ID|an|Identitas lead', 'Company Name|t|Nama perusahaan pelanggan', 'Contact Person|t|Nama kontak pelanggan',
        'Email|em|Email pelanggan', 'Phone Number|ph|Nomor telepon pelanggan', 'Lead Source|ss|Sumber lead|Website,Referral,Social Media,Event,Cold Call',
        'Sales Owner|co|Sales yang bertanggung jawab', 'Deal Value|cur|Nilai potensi penjualan', 'Pipeline Stage|ss|Tahapan penjualan|Prospecting,Qualification,Proposal,Negotiation,Closed Won,Closed Lost',
        'Follow-up Date|d|Jadwal follow-up', 'Closing Date|d|Tanggal closing', 'Probability|pct|Persentase peluang closing', 'Status|ss|Status lead|New,Contacted,Qualified,Won,Lost', 'Notes|lt|Catatan penjualan'
      ] },
    { id: 'tpl-creative', badge: 'Creative & Design', name: 'Creative & Design Request', tableName: 'Creative & Design Management', color: '#db2777', icon: 'palette',
      desc: 'Permintaan campaign & desain: brief, PIC, nomor tiket, dan durasi pengerjaan otomatis.', idPrefix: 'TKT',
      cols: [
        'Campaign Name|t|Nama campaign', 'Brand|ss|Brand yang dikerjakan|Brand A,Brand B,Brand C', 'Brief|lt|Detail brief pekerjaan', 'Marcom|co|PIC / Marcom yang bertanggung jawab',
        'Status|ss|Status pekerjaan|To Do,On Progress,Review,FA', 'Ticket Number|an|Nomor tiket pekerjaan', 'Turunan|ss|Kategori turunan pekerjaan|Poster,Banner,Social Media,Video,Packaging',
        'Ticket Acceptance|d|Tanggal penerimaan tiket', 'Date|d|Tanggal pekerjaan', 'Ticket FA|d|Tanggal Ticket FA', 'Comment|lt|Catatan atau revisi',
        'Work Duration|f|Durasi pengerjaan (hari kerja, tanpa Sabtu/Minggu)||{Ticket FA} - {Ticket Acceptance}'
      ] },
    { id: 'tpl-product', badge: 'Product', name: 'Product Development Management', tableName: 'Product Management', color: '#7c3aed', icon: 'rocket',
      desc: 'Roadmap produk, permintaan fitur, prioritas, target rilis & biaya pengembangan.', idPrefix: 'PRD',
      cols: [
        'Product Name|t|Nama produk', 'Product ID|an|Identitas produk', 'Product Category|ss|Kategori produk|Software,Hardware,Service,Content', 'Product Owner|co|PIC pengembangan produk',
        'Product Description|lt|Deskripsi produk', 'Feature Request|lt|Permintaan fitur baru', 'Priority|ss|Tingkat prioritas|Low,Medium,High,Critical',
        'Roadmap Stage|ss|Tahapan pengembangan|Idea,Discovery,Design,Development,Testing,Launched', 'Start Date|d|Tanggal mulai pengembangan', 'Target Release|d|Target peluncuran',
        'Development Cost|cur|Biaya pengembangan', 'Status|ss|Status produk|Planned,In Development,Released,On Hold', 'Product Files|att|File pendukung produk', 'Comment|lt|Catatan pengembangan'
      ] },
    { id: 'tpl-engineering', badge: 'Engineering / IT', name: 'Development & Bug Tracking', tableName: 'Engineering Management', color: '#0f766e', icon: 'code',
      desc: 'Tiket teknis, sprint, status bug, link repository & durasi pengerjaan.', idPrefix: 'ENG',
      cols: [
        'Task Name|t|Nama pekerjaan teknis', 'Ticket ID|an|Nomor tiket pekerjaan', 'Issue Title|t|Judul masalah atau bug', 'Issue Type|ss|Jenis pekerjaan atau masalah|Bug,Feature,Improvement,Maintenance',
        'Description|lt|Detail masalah atau pekerjaan', 'Developer|co|Developer yang bertanggung jawab', 'Sprint|ss|Sprint pengembangan|Sprint 1,Sprint 2,Sprint 3,Backlog',
        'Priority|ss|Prioritas pekerjaan|Low,Medium,High,Critical', 'Start Date|d|Tanggal mulai pengerjaan', 'Due Date|d|Batas waktu pengerjaan',
        'Bug Status|ss|Status bug|Open,In Progress,In Review,Resolved,Closed', 'Resolution|lt|Solusi atau penyelesaian', 'Repository Link|url|Link repository',
        'Work Duration|f|Durasi pengerjaan (hari kerja)||{Due Date} - {Start Date}', 'Comment|lt|Catatan teknis'
      ] },
    { id: 'tpl-operations', badge: 'Operations', name: 'Business Operations Management', tableName: 'Operations Management', color: '#475569', icon: 'gear',
      desc: 'Proses operasional, SOP, frekuensi, jadwal evaluasi & KPI operasional.', idPrefix: 'OPS',
      cols: [
        'Process Name|t|Nama proses operasional', 'Process ID|an|Identitas proses', 'Department|ss|Divisi yang menjalankan proses|Marketing,Sales,Finance,HR,IT,Operations',
        'Process Owner|co|PIC proses', 'Process Description|lt|Deskripsi proses', 'SOP Document|att|Dokumen SOP (file atau link)', 'Process Category|ss|Kategori proses|Core,Support,Management',
        'Frequency|ss|Frekuensi pelaksanaan|Daily,Weekly,Monthly,Quarterly,Yearly', 'Start Date|d|Tanggal mulai proses', 'Last Review|d|Tanggal evaluasi terakhir', 'Next Review|d|Jadwal evaluasi berikutnya',
        'Operational KPI|n|Nilai KPI operasional', 'Status|ss|Status proses|Active,Under Review,Inactive', 'Comment|lt|Catatan operasional'
      ] },
    { id: 'tpl-hr', badge: 'Human Resources', name: 'Employee & Recruitment Management', tableName: 'HR Management', color: '#e11d48', icon: 'users',
      desc: 'Data karyawan, status kepegawaian, rekrutmen, rating kinerja & dokumen.', idPrefix: 'EMP',
      cols: [
        'Employee Name|t|Nama karyawan', 'Employee ID|an|Nomor identitas karyawan', 'Position|t|Jabatan karyawan', 'Department|ss|Divisi karyawan|Marketing,Sales,Finance,HR,IT,Operations',
        'Employment Type|ss|Jenis hubungan kerja|Full-time,Part-time,Contract,Intern', 'Email|em|Email karyawan', 'Phone Number|ph|Nomor telepon karyawan', 'Manager|co|Atasan langsung',
        'Join Date|d|Tanggal mulai bekerja', 'Employment Status|ss|Status kepegawaian|Active,Probation,On Leave,Resigned', 'Recruitment Status|ss|Status proses rekrutmen|Applied,Screening,Interview,Offering,Hired,Rejected',
        'Performance Rating|rt|Penilaian kinerja', 'Documents|att|Dokumen karyawan', 'Comment|lt|Catatan HR'
      ] },
    { id: 'tpl-finance', badge: 'Finance', name: 'Financial Management', tableName: 'Finance Management', color: '#ca8a04', icon: 'wallet',
      desc: 'Transaksi, anggaran, invoice, status pembayaran & PIC keuangan (Rupiah).', idPrefix: 'TRX',
      cols: [
        'Transaction Name|t|Nama transaksi', 'Transaction ID|an|Identitas transaksi', 'Transaction Type|ss|Jenis transaksi|Income,Expense,Transfer', 'Category|ss|Kategori keuangan|Operational,Salary,Marketing,Tax,Equipment,Other',
        'Department|ss|Divisi terkait|Marketing,Sales,Finance,HR,IT,Operations', 'Amount|cur|Nilai transaksi', 'Budget|cur|Anggaran yang tersedia', 'Invoice Number|t|Nomor invoice', 'Vendor / Client|t|Nama vendor atau klien',
        'Transaction Date|d|Tanggal transaksi', 'Due Date|d|Batas waktu pembayaran', 'Payment Status|ss|Status pembayaran|Unpaid,Partial,Paid,Overdue', 'Finance Owner|co|PIC keuangan', 'Invoice File|att|Lampiran invoice', 'Comment|lt|Catatan transaksi'
      ] },
    { id: 'tpl-project', badge: 'Project Management', name: 'Project & Task Tracking', tableName: 'Project Management', color: '#2563eb', icon: 'check',
      desc: 'Proyek, PM & tim, prioritas, progress, anggaran & file proyek.', idPrefix: 'PRJ',
      cols: [
        'Project Name|t|Nama proyek', 'Project ID|an|Identitas proyek', 'Client Name|t|Nama klien', 'Department|ss|Divisi pelaksana|Marketing,Sales,Finance,HR,IT,Operations', 'Project Manager|co|Penanggung jawab proyek',
        'Team Members|co|Anggota tim proyek', 'Project Description|lt|Deskripsi proyek', 'Priority|ss|Prioritas proyek|Low,Medium,High,Urgent', 'Start Date|d|Tanggal mulai proyek', 'Due Date|d|Batas waktu proyek',
        'Progress|pct|Persentase penyelesaian', 'Project Budget|cur|Anggaran proyek', 'Project Status|ss|Status proyek|Not Started,In Progress,On Hold,Completed,Cancelled', 'Project Files|att|File proyek', 'Comment|lt|Catatan proyek'
      ] },
    { id: 'tpl-support', badge: 'Customer Support', name: 'Customer Service Management', tableName: 'Customer Support Management', color: '#0891b2', icon: 'heart',
      desc: 'Tiket keluhan pelanggan, agen, prioritas, durasi penyelesaian & penilaian.', idPrefix: 'CS',
      cols: [
        'Ticket Title|t|Judul tiket keluhan', 'Ticket ID|an|Nomor tiket', 'Customer Name|t|Nama pelanggan', 'Email|em|Email pelanggan', 'Phone Number|ph|Nomor telepon pelanggan',
        'Issue Type|ss|Jenis permasalahan|Technical,Billing,Product,Delivery,General', 'Description|lt|Detail keluhan', 'Support Agent|co|Petugas yang menangani', 'Priority|ss|Tingkat prioritas|Low,Medium,High,Urgent',
        'Created Date|ct|Waktu tiket dibuat', 'Due Date|d|Target penyelesaian', 'Resolution|lt|Solusi permasalahan', 'Resolution Time|f|Durasi penyelesaian (hari kerja sejak tiket dibuat)||{Due Date} - {Created Date}',
        'Ticket Status|ss|Status tiket|Open,In Progress,Waiting Customer,Resolved,Closed', 'Customer Feedback|rt|Penilaian pelanggan'
      ] },
    { id: 'tpl-procurement', badge: 'Procurement', name: 'Purchase & Supplier Management', tableName: 'Procurement Management', color: '#b45309', icon: 'box',
      desc: 'Permintaan pembelian, supplier, total biaya otomatis, persetujuan & pengiriman.', idPrefix: 'PO',
      cols: [
        'Purchase Name|t|Nama permintaan pembelian', 'Purchase ID|an|Identitas pembelian', 'Item Name|t|Nama barang', 'Item Category|ss|Kategori barang|Office Supplies,Equipment,Raw Material,Service,Software',
        'Supplier|t|Nama pemasok', 'Quantity|n|Jumlah barang', 'Unit Price|cur|Harga satuan', 'Total Cost|f|Total biaya pembelian (Quantity × Unit Price)||{Quantity} * {Unit Price}', 'Requester|co|Pemohon pembelian',
        'Request Date|d|Tanggal permintaan', 'Required Date|d|Tanggal barang dibutuhkan', 'Approval Status|ss|Status persetujuan|Pending,Approved,Rejected', 'Delivery Status|ss|Status pengiriman|Not Ordered,Ordered,In Transit,Delivered',
        'Purchase Order|att|Dokumen purchase order (file atau link)', 'Comment|lt|Catatan pembelian'
      ] },
    { id: 'tpl-legal', badge: 'Legal', name: 'Contract & Compliance Management', tableName: 'Legal Management', color: '#1e3a5f', icon: 'shield',
      desc: 'Kontrak, pihak terkait, masa berlaku, perpanjangan, review & kepatuhan.', idPrefix: 'CTR',
      cols: [
        'Contract Name|t|Nama kontrak', 'Contract ID|an|Identitas kontrak', 'Contract Type|ss|Jenis kontrak|Vendor,Client,Employment,NDA,Partnership,Lease', 'Counterparty|t|Pihak yang bekerja sama',
        'Department|ss|Divisi terkait|Marketing,Sales,Finance,HR,IT,Operations', 'Legal Owner|co|PIC legal', 'Contract Value|cur|Nilai kontrak', 'Start Date|d|Tanggal mulai kontrak', 'Expiry Date|d|Tanggal berakhir kontrak',
        'Renewal Date|d|Jadwal perpanjangan', 'Review Status|ss|Status pemeriksaan|Draft,In Review,Reviewed,Revision Needed', 'Compliance Status|ss|Status kepatuhan|Compliant,Non-Compliant,Under Audit',
        'Contract Document|att|Dokumen kontrak', 'Approval Status|ss|Status persetujuan|Pending,Approved,Rejected', 'Comment|lt|Catatan legal'
      ] },
    { id: 'tpl-logistics', badge: 'Logistics', name: 'Shipment & Inventory Management', tableName: 'Logistics Management', color: '#84cc16', icon: 'truck',
      desc: 'Pengiriman, kurir, estimasi & aktual kedatangan, biaya & nomor pelacakan.', idPrefix: 'SHP',
      cols: [
        'Shipment Name|t|Nama pengiriman', 'Shipment ID|an|Identitas pengiriman', 'Order ID|t|Nomor pesanan', 'Product Name|t|Nama produk', 'Quantity|n|Jumlah barang', 'Origin|t|Lokasi asal', 'Destination|t|Lokasi tujuan',
        'Courier|t|Nama jasa pengiriman', 'Shipping Date|d|Tanggal pengiriman', 'Estimated Arrival|d|Estimasi kedatangan', 'Actual Arrival|d|Tanggal kedatangan aktual', 'Shipping Cost|cur|Biaya pengiriman',
        'Delivery Status|ss|Status pengiriman|Preparing,Shipped,In Transit,Delivered,Returned', 'Tracking Number|t|Nomor pelacakan', 'Comment|lt|Catatan pengiriman'
      ] },
    { id: 'tpl-admin', badge: 'Administration', name: 'Document & Office Management', tableName: 'Administration Management', color: '#0ea5e9', icon: 'book',
      desc: 'Arsip dokumen, pemilik, kedaluwarsa, persetujuan & pengarsipan.', idPrefix: 'DOC',
      cols: [
        'Document Name|t|Nama dokumen', 'Document ID|an|Identitas dokumen', 'Document Type|ss|Jenis dokumen|Letter,Invoice,Contract,Report,Policy,Other', 'Department|ss|Divisi pemilik dokumen|Marketing,Sales,Finance,HR,IT,Operations',
        'Document Owner|co|PIC dokumen', 'Description|lt|Deskripsi dokumen', 'Created Date|ct|Tanggal pembuatan', 'Expiry Date|d|Tanggal kedaluwarsa', 'Document Link|url|Link dokumen', 'Attachment|att|File dokumen',
        'Approval Status|ss|Status persetujuan|Pending,Approved,Rejected', 'Archive Status|ss|Status pengarsipan|Active,Archived', 'Last Updated|mt|Tanggal pembaruan terakhir', 'Comment|lt|Catatan administrasi'
      ] },
    { id: 'tpl-management', badge: 'Management', name: 'Executive & KPI Dashboard', tableName: 'Management Dashboard', color: '#1e293b', icon: 'trophy',
      desc: 'Objective & key result, target vs aktual, persentase pencapaian otomatis.', idPrefix: 'OBJ',
      cols: [
        'Objective Name|t|Nama tujuan perusahaan', 'Objective ID|an|Identitas objective', 'Department|ss|Divisi terkait|Marketing,Sales,Finance,HR,IT,Operations', 'Key Result|lt|Hasil utama yang ditargetkan',
        'KPI Category|ss|Kategori KPI|Financial,Customer,Internal Process,Learning & Growth', 'KPI Owner|co|PIC KPI', 'KPI Target|n|Target KPI', 'Actual Result|n|Hasil aktual',
        'Achievement|f|Persentase pencapaian (Actual Result ÷ KPI Target × 100)|percent|{Actual Result} / {KPI Target} * 100', 'Reporting Period|ss|Periode pelaporan|Monthly,Quarterly,Semester,Yearly',
        'Start Date|d|Tanggal awal pengukuran', 'End Date|d|Tanggal akhir pengukuran', 'Progress|pct|Progress pencapaian', 'Status|ss|Status objective|On Track,At Risk,Off Track,Achieved', 'Management Notes|lt|Catatan manajemen'
      ] },
    { id: 'tpl-bizdev', badge: 'Business Development', name: 'Partnership & Growth Management', tableName: 'Business Development Management', color: '#c026d3', icon: 'compass',
      desc: 'Peluang bisnis, calon mitra, tahapan kerja sama, estimasi nilai & follow-up.', idPrefix: 'OPP',
      cols: [
        'Opportunity Name|t|Nama peluang bisnis', 'Opportunity ID|an|Identitas peluang', 'Partner Name|t|Nama calon mitra', 'Company Name|t|Nama perusahaan mitra', 'Contact Person|t|Nama kontak mitra', 'Email|em|Email kontak mitra',
        'Opportunity Type|ss|Jenis peluang bisnis|Partnership,Reseller,Investor,Distribution,Collaboration', 'Business Owner|co|PIC pengembangan bisnis', 'Deal Value|cur|Estimasi nilai kerja sama', 'Expected Closing|d|Target penyelesaian kerja sama',
        'Partnership Stage|ss|Tahapan kerja sama|Identified,Initial Contact,Negotiation,Agreement,Active',  'Probability|pct|Peluang keberhasilan', 'Next Follow-up|d|Jadwal tindak lanjut',
        'Status|ss|Status peluang|Open,In Progress,Won,Lost,On Hold', 'Agreement Document|att|Dokumen kerja sama', 'Comment|lt|Catatan pengembangan bisnis'
      ] }
  ];

  function buildIndustryTable(tplId, tableId) {
    const tpl = INDUSTRY_TEMPLATES.find(t => t.id === tplId);
    if (!tpl) return null;
    const fields = tpl.cols.map((spec, i) => {
      const p = spec.split('|');
      const code = p[1];
      const f = { id: 'f_' + (i + 1) + '_' + p[0].toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''), name: p[0], type: IND_TYPE_MAP[code], width: IND_WIDTH[code] || 160, hint: p[2] || '' };
      if (code === 'ss' || code === 'ms') f.options = (p[3] || '').split(',').filter(Boolean).map((l, k) => ({ label: l, bg: IND_TONES[k % IND_TONES.length] }));
      if (code === 'an') { f.autoNumber = tpl.idPrefix; f.width = 130; }
      if (code === 'f') {
        // 'Nama|f|Fungsi|format|rumus' atau 'Nama|f|Fungsi||rumus'
        f.formula = p[4] || '';
        if (p[3]) f.formulaFormat = p[3];
      }
      return f;
    });
    return { id: tableId, name: tpl.tableName, hidden: false, fields, records: [] };
  }

  // Nomor otomatis: PREFIX-0001, naik terus dari angka terbesar yang sudah ada.
  function applyAutoNumbers(tbl, rec) {
    (tbl.fields || []).forEach(f => {
      if (!f.autoNumber || rec[f.id]) return;
      let max = 0;
      (tbl.records || []).forEach(r => { const m = /(\d+)\s*$/.exec(String(r[f.id] || '')); if (m) max = Math.max(max, +m[1]); });
      rec[f.id] = f.autoNumber + '-' + String(max + 1).padStart(4, '0');
    });
    return rec;
  }

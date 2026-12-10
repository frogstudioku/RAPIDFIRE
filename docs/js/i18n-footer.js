/* Terjemahan halaman footer. */
'use strict';

  const FOOTER_I18N_PAIRS = [
[
"Unite all your databases, apps & AI agents",
"Satukan seluruh database, aplikasi & agen AI"
],
[
"Build a unified work system with linked tables, real-time formulas, and multi-view layouts.",
"Bangun sistem kerja terpadu dengan relasi antar-tabel, formula real-time, dan tampilan multi-view."
],
[
"Open the Live Base Now",
"Buka Live Base Sekarang"
],
[
"Linked Tables",
"Relasi Antar-Tabel"
],
[
"Connect campaigns, schedules, and budgets in a single source of truth.",
"Hubungkan kampanye, jadwal, dan anggaran dalam satu sumber kebenaran."
],
[
"Instant Multi-View",
"Multi-View Instan"
],
[
"Switch between Grid, Kanban, Calendar, and Gallery in one click.",
"Beralih antara Grid, Kanban, Calendar, dan Gallery dalam satu klik."
],
[
"21 Field Types",
"21 Tipe Kolom"
],
[
"Supports Rupiah, formulas, attachments, barcodes, and action buttons.",
"Mendukung Rupiah, rumus formula, lampiran, barcode, dan tombol aksi."
],
[
"Build internal apps in seconds",
"Buat aplikasi internal dalam hitungan detik"
],
[
"Use ready-made templates or build a custom table schema without writing code.",
"Gunakan template siap pakai atau bangun skema tabel kustom tanpa menulis kode."
],
[
"Create a New Base",
"Buat Base Baru"
],
[
"Add and change column structure anytime, on the fly.",
"Tambah dan ubah struktur kolom kapan saja secara langsung."
],
[
"Public Input Forms",
"Form Input Publik"
],
[
"Collect data from field teams straight into your tables.",
"Kumpulkan data dari tim lapangan langsung ke dalam tabel."
],
[
"Dark & Light Themes",
"Tema Gelap & Terang"
],
[
"Comfortable for long work sessions.",
"Nyaman digunakan untuk sesi kerja panjang."
],
[
"AI agents that work right inside every table",
"Agen AI yang bekerja langsung di setiap tabel"
],
[
"Summarize project progress, total budgets, and add rows automatically with Core AI.",
"Ringkas progres proyek, hitung total anggaran, dan tambahkan baris otomatis dengan Core AI."
],
[
"Try Core AI in a Base",
"Coba Core AI di Base"
],
[
"Automatic Summaries",
"Ringkasan Otomatis"
],
[
"Analyze the status of all deliverables with a single command.",
"Analisis status seluruh deliverable dalam satu perintah."
],
[
"Fast Row Generation",
"Generasi Baris Cepat"
],
[
"Add new campaign items directly through the Core AI assistant.",
"Tambahkan item kampanye baru langsung melalui asisten Core AI."
],
[
"Budget Audit",
"Audit Anggaran"
],
[
"Track accumulated Rupiah costs instantly.",
"Pantau akumulasi biaya Rupiah secara instan."
],
[
"Connect Firetable data to Claude MCP",
"Hubungkan data Firetable ke Claude MCP"
],
[
"Access and update your operational data directly through the Model Context Protocol.",
"Akses dan perbarui data operasional Anda langsung melalui Model Context Protocol."
],
[
"Open Workspace",
"Buka Workspace"
],
[
"Context Sync",
"Sinkronisasi Konteks"
],
[
"Bring table structures and records to your AI assistant.",
"Bawa struktur tabel dan record ke asisten AI Anda."
],
[
"Natural Language Queries",
"Kueri Bahasa Alami"
],
[
"Ask about project status and deadlines without SQL.",
"Tanyakan status proyek dan tenggat waktu tanpa SQL."
],
[
"Controlled Security",
"Keamanan Terkendali"
],
[
"Access permissions based on workspace and team role.",
"Izin akses berbasis workspace dan role tim."
],
[
"Enterprise-scale data without limits",
"Skala data tingkat enterprise tanpa batas"
],
[
"Manage thousands to millions of records across departments with responsive performance.",
"Kelola ribuan hingga jutaan record lintas departemen dengan performa responsif."
],
[
"Open Universal Analytics",
"Buka Universal Analytics"
],
[
"Cross-Base Aggregation",
"Agregasi Lintas-Base"
],
[
"Combine metrics from multiple workspaces in a single report.",
"Gabungkan metrik dari berbagai workspace dalam satu laporan."
],
[
"Dynamic Pivots",
"Pivot Dinamis"
],
[
"Group data by status, owner, or table.",
"Kelompokkan data berdasarkan status, PIC, atau tabel."
],
[
"Fast Performance",
"Performa Cepat"
],
[
"Instant filtering and search across all rows.",
"Penyaringan dan pencarian instan di seluruh baris."
],
[
"Unified Product Roadmap & Launches",
"Roadmap & Peluncuran Produk Terpadu"
],
[
"Manage quarterly releases, feature priorities, and product team allocation.",
"Kelola rilis kuartalan, prioritas fitur, dan alokasi tim produk."
],
[
"Open Q4 Product Launch",
"Buka Q4 Product Launch"
],
[
"Sprints & Milestones",
"Sprint & Milestone"
],
[
"Track every deliverable through to release.",
"Pantau setiap deliverable hingga rilis."
],
[
"Starred Priorities",
"Prioritas Bintang"
],
[
"Flag the most critical tasks.",
"Tandai tugas paling kritis."
],
[
"Team Collaboration",
"Kolaborasi Tim"
],
[
"Assign an owner to every item.",
"Tetapkan PIC di setiap item."
],
[
"Campaign Operations & Creative Production",
"Operasional Kampanye & Produksi Kreatif"
],
[
"Track marcom tickets, poster assets, and campaign air schedules.",
"Lacak tiket marcom, materi poster, dan jadwal tayang kampanye."
],
[
"Open Campaign Tracker",
"Buka Campaign Tracker"
],
[
"Campaign Calendar",
"Kalender Kampanye"
],
[
"Visualize all go-live deadlines.",
"Visualisasikan seluruh tenggat tayang."
],
[
"Ticket Status",
"Status Tiket"
],
[
"Monitor stages from To do to Done.",
"Pantau tahap To do hingga Done."
],
[
"Budget Control",
"Kontrol Anggaran"
],
[
"Calculate VAT and production costs automatically.",
"Hitung PPN dan biaya produksi otomatis."
],
[
"Cross-Division Project Management",
"Manajemen Proyek Lintas Divisi"
],
[
"Coordinate deadlines, owner workloads, and approvals.",
"Koordinasikan tenggat waktu, beban kerja PIC, dan persetujuan."
],
[
"Kanban Board",
"Papan Kanban"
],
[
"Drag work status with ease.",
"Geser status pekerjaan dengan mudah."
],
[
"Group Organization",
"Pengelompokan Grup"
],
[
"Group rows by owner or status.",
"Kelompokkan baris per PIC atau status."
],
[
"Progress Audit",
"Audit Progres"
],
[
"See real-time completion rates.",
"Lihat tingkat penyelesaian real-time."
],
[
"Standardize Operational Processes",
"Standardisasi Proses Operasional"
],
[
"Turn manual processes into structured, measurable workflows.",
"Ubah proses manual menjadi alur kerja terstruktur dan terukur."
],
[
"Open Analytics",
"Buka Analytics"
],
[
"SLA & Work Duration",
"SLA & Durasi Kerja"
],
[
"Calculate working days automatically.",
"Hitung hari kerja otomatis."
],
[
"Document Attachments",
"Lampiran Dokumen"
],
[
"Keep proof and supporting files on every row.",
"Simpan bukti dan file pendukung di tiap baris."
],
[
"WhatsApp & Email Actions",
"Aksi WhatsApp & Email"
],
[
"Reach the owner in one click.",
"Hubungi PIC dalam satu klik."
],
[
"Ecommerce Fair & Promo Calendar 2026",
"Ecommerce Fair & Promo Kalender 2026"
],
[
"Manage the 11.11 and 12.12 campaigns and brand fairs in one system.",
"Kelola kampanye 11.11, 12.12, dan pameran brand dalam satu sistem."
],
[
"Open Ecommerce Fair 2026",
"Buka Ecommerce Fair 2026"
],
[
"Monthly Tabs",
"Tab Bulanan"
],
[
"Keep November and December campaigns separate.",
"Pisahkan kampanye November dan December."
],
[
"11% VAT Calculation",
"Perhitungan PPN 11%"
],
[
"Automatic formulas on every budget row.",
"Rumus otomatis di setiap baris anggaran."
],
[
"Quick Approvals",
"Persetujuan Cepat"
],
[
"Tick approval status right in the grid.",
"Centang status approval langsung di grid."
],
[
"Ready-to-Use Blueprints & AI Plays Collection",
"Koleksi Blueprint & AI Plays Siap Pakai"
],
[
"Get started faster with proven templates for creative, product, and operations teams.",
"Mulai lebih cepat dengan template teruji untuk tim kreatif, produk, dan operasional."
],
[
"Browse the Template Gallery",
"Lihat Galeri Template"
],
[
"12 complete columns with automatic working-day calculation.",
"12 kolom lengkap dengan perhitungan hari kerja otomatis."
],
[
"Ready for monthly promo campaigns.",
"Siap untuk kampanye promo bulanan."
],
[
"Track OKRs and product launches.",
"Lacak OKR dan peluncuran produk."
],
[
"Firetable Template Gallery",
"Galeri Template Firetable"
],
[
"Choose from a wide range of ready-made templates and customize their columns.",
"Pilih dari berbagai template siap pakai dan sesuaikan kolomnya."
],
[
"Open Template Gallery",
"Buka Galeri Template"
],
[
"Full Customization",
"Kustomisasi Penuh"
],
[
"Rename columns, change label colors, and edit formulas.",
"Ubah nama kolom, warna label, dan rumus."
],
[
"Easy Duplication",
"Duplikasi Mudah"
],
[
"Copy a table with or without its data.",
"Gandakan tabel beserta atau tanpa datanya."
],
[
"CSV Import",
"Impor CSV"
],
[
"Bring in your existing data in seconds.",
"Masukkan data lama Anda dalam hitungan detik."
],
[
"Real stories from product leaders building modern work systems.",
"Kisah nyata para pemimpin produk membangun sistem kerja modern."
],
[
"Case Studies",
"Studi Kasus"
],
[
"Best practices for managing large campaigns.",
"Praktik terbaik pengelolaan kampanye besar."
],
[
"Data Architecture",
"Arsitektur Data"
],
[
"Tips for building clean relational tables.",
"Tips menyusun tabel relasional yang rapi."
],
[
"Work Automation",
"Otomasi Kerja"
],
[
"Cut down your team's repetitive work.",
"Kurangi pekerjaan berulang tim Anda."
],
[
"Trusted by Operations & Creative Teams",
"Dipercaya Tim Operasional & Kreatif"
],
[
"See how teams sped up campaign execution by up to 3x.",
"Lihat bagaimana tim meningkatkan kecepatan eksekusi kampanye hingga 3x lipat."
],
[
"View the Live Demo Base",
"Lihat Live Demo Base"
],
[
"Real-Time Collaboration",
"Kolaborasi Real-Time"
],
[
"One source of data for design and marcom.",
"Satu sumber data untuk desain dan marcom."
],
[
"Status Transparency",
"Transparansi Status"
],
[
"No more missed tickets.",
"Tidak ada lagi tiket yang terlewat."
],
[
"Instant Reports",
"Laporan Instan"
],
[
"Executive summaries, always ready.",
"Ringkasan eksekutif selalu siap."
],
[
"Product Insights & AI Workflows",
"Wawasan Produk & AI Workflows"
],
[
"Latest articles on team productivity, formulas, and AI.",
"Artikel terbaru seputar produktivitas tim, rumus formula, dan AI."
],
[
"Back to Home",
"Kembali ke Beranda"
],
[
"Formula Guide",
"Panduan Formula"
],
[
"Calculate working days automatically, excluding weekends.",
"Hitung hari kerja otomatis tanpa akhir pekan."
],
[
"AI Integration",
"Integrasi AI"
],
[
"Use Core AI to summarize your data.",
"Memanfaatkan Core AI untuk ringkasan data."
],
[
"Feature Releases",
"Rilis Fitur"
],
[
"The latest updates to the Firetable platform.",
"Pembaruan terbaru platform Firetable."
],
[
"Learn to design databases, formulas, and analytics dashboards.",
"Pelajari cara merancang database, formula, dan dashboard analitik."
],
[
"Start Practicing in a Base",
"Mulai Praktik di Base"
],
[
"Basics Module",
"Modul Dasar"
],
[
"Get to know the 21 functional field types.",
"Mengenal 21 tipe kolom fungsional."
],
[
"Formula Module",
"Modul Formula"
],
[
"Build automatic calculations across columns.",
"Membuat kalkulasi otomatis antar kolom."
],
[
"Analytics Module",
"Modul Analitik"
],
[
"Read pivot tables across workspaces.",
"Membaca tabel pivot lintas-workspace."
],
[
"Official Builder Certification",
"Sertifikasi Builder Resmi"
],
[
"Validate your skills in building operational systems on Firetable.",
"Validasi keahlian Anda dalam membangun sistem operasional berbasis Firetable."
],
[
"Fundamentals of data modeling and views.",
"Dasar pemodelan data dan tampilan."
],
[
"Complex formulas and cross-workspace analytics.",
"Formula kompleks dan analitik silang."
],
[
"Multi-team workspace governance.",
"Tata kelola workspace multi-tim."
],
[
"Help Center & User Guides",
"Pusat Bantuan & Panduan Pengguna"
],
[
"Find quick answers about managing tables, columns, and features.",
"Temukan jawaban cepat seputar pengelolaan tabel, kolom, dan fitur."
],
[
"Open Base Editor",
"Buka Base Editor"
],
[
"Keyboard Shortcuts",
"Pintasan Keyboard"
],
[
"Use Ctrl/Cmd + K for quick search.",
"Gunakan Ctrl/Cmd + K untuk pencarian cepat."
],
[
"Resize Columns",
"Ubah Ukuran Kolom"
],
[
"Drag the column header edge left or right.",
"Geser garis tepi header kolom ke kiri/kanan."
],
[
"Undo Changes",
"Undo Perubahan"
],
[
"Restore your latest edit anytime.",
"Kembalikan suntingan terakhir kapan saja."
],
[
"API Documentation & Integrations",
"Dokumentasi API & Integrasi"
],
[
"Connect external systems to the Firetable data structure.",
"Hubungkan sistem eksternal dengan struktur data Firetable."
],
[
"Read and write records programmatically.",
"Baca dan tulis record secara terprogram."
],
[
"Send notifications when status changes.",
"Kirim notifikasi saat status berubah."
],
[
"Direct connection to AI assistants.",
"Koneksi langsung ke asisten AI."
],
[
"Firetable Builder Community",
"Komunitas Builder Firetable"
],
[
"Share templates, formulas, and workflow solutions with other users.",
"Berbagi template, rumus formula, dan solusi alur kerja bersama pengguna lain."
],
[
"Explore Templates",
"Jelajahi Template"
],
[
"Discussion Forum",
"Forum Diskusi"
],
[
"Q&A on real-world use cases.",
"Tanya jawab seputar kasus penggunaan."
],
[
"Template Sharing",
"Berbagi Template"
],
[
"Use community blueprints.",
"Gunakan blueprint komunitas."
],
[
"Monthly Events",
"Acara Bulanan"
],
[
"Demo sessions for the latest features.",
"Sesi demo fitur terbaru."
],
[
"About Firetable",
"Tentang Firetable"
],
[
"Our mission is to empower every team to build their own software.",
"Misi kami adalah memberdayakan setiap tim untuk membangun perangkat lunak mereka sendiri."
],
[
"Enter the Workspace",
"Masuk ke Workspace"
],
[
"User Focus",
"Fokus Pengguna"
],
[
"Designed to be flexible and easy to understand.",
"Dirancang agar fleksibel dan mudah dipahami."
],
[
"Artificial intelligence built into the core of your workflow.",
"Kecerdasan buatan tertanam di inti alur kerja."
],
[
"High Reliability",
"Keandalan Tinggi"
],
[
"Supports your team's daily operations.",
"Mendukung operasional harian tim Anda."
],
[
"Join Our Team",
"Bergabung Bersama Tim Kami"
],
[
"Build the future of collaborative apps and AI agents with us.",
"Bangun masa depan aplikasi kolaboratif dan agen AI bersama kami."
],
[
"Distributed systems and responsive interfaces.",
"Sistem terdistribusi dan antarmuka responsif."
],
[
"Intuitive user experiences.",
"Pengalaman pengguna yang intuitif."
],
[
"Helping teams achieve their best results.",
"Membantu tim mencapai hasil terbaik."
],
[
"Firetable for Enterprise Scale",
"Firetable untuk Skala Enterprise"
],
[
"Full control, data security, and scalability for large organizations.",
"Kontrol penuh, keamanan data, dan skalabilitas untuk organisasi besar."
],
[
"Open Enterprise Analytics",
"Buka Analytics Enterprise"
],
[
"Centralized Governance",
"Tata Kelola Terpusat"
],
[
"Manage many workspaces within one organization.",
"Kelola banyak workspace dalam satu organisasi."
],
[
"Layered Security",
"Keamanan Berlapis"
],
[
"Data protection and strict access control.",
"Perlindungan data dan kontrol akses ketat."
],
[
"Dedicated Support",
"Dukungan Khusus"
],
[
"Guidance on workflow architecture.",
"Pendampingan arsitektur alur kerja."
],
[
"Flexible Plans for Every Team Size",
"Paket Fleksibel untuk Setiap Ukuran Tim"
],
[
"Start free and scale capacity as your needs grow.",
"Mulai gratis dan tingkatkan kapasitas seiring berkembangnya kebutuhan Anda."
],
[
"Start Free Now",
"Mulai Gratis Sekarang"
],
[
"Unlimited Bases for individuals and small teams.",
"Base tak terbatas untuk individu dan tim kecil."
],
[
"Full collaboration, calendar & gallery views.",
"Kolaborasi penuh, tampilan kalender & galeri."
],
[
"Cross-workspace analytics and HyperDB.",
"Analitik lintas-workspace dan HyperDB."
],
[
"Data Security & Privacy",
"Keamanan & Privasi Data"
],
[
"Your operational data is stored to the highest protection standards.",
"Data operasional Anda tersimpan dengan standar perlindungan tertinggi."
],
[
"Privacy Protected",
"Privasi Terjaga"
],
[
"Your data is never used to train public models.",
"Data Anda tidak digunakan untuk melatih model publik."
],
[
"Local & Cloud Storage",
"Penyimpanan Lokal & Cloud"
],
[
"Fast, reliable syncing.",
"Sinkronisasi cepat dan andal."
],
[
"Sharing Controls",
"Kontrol Berbagi"
],
[
"Decide who can view your Base.",
"Atur siapa saja yang dapat melihat Base Anda."
]
];

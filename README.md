# Firetable

Struktur:
- `public/index.html` — kerangka HTML
- `public/css/styles.css` — gaya kustom
- `public/js/*.js` — kode aplikasi (dimuat berurutan oleh index.html; urutan tag `<script>` penting)

Menjalankan lokal: `cd public && python3 -m http.server 8080`, lalu buka http://localhost:8080
(tambahkan `localhost` di Firebase Auth → Authorized domains bila perlu).

Deploy: `npm i -g firebase-tools && firebase login && firebase deploy --only hosting`

Catatan: semua file JS berbagi satu lingkup global (bukan ES modules). Fungsi dan variabel
di satu file bisa dipakai file lain selama file itu dimuat lebih dulu atau dipanggil saat runtime.
Jangan mengubah urutan tag `<script>` tanpa menguji ulang.

## Workspace bersama (Tahap 1)
- Data workspace dan base disimpan di koleksi bersama Firestore (`workspaces`, `memberships`), kode ada di `js/sharing.js`.
- Setelah undangan tersimpan, aplikasi menyiapkan pesan email (Gmail / aplikasi email / salin) yang dikirim dari email Anda sendiri. Penerima melihat undangan saat login dengan email yang sama (harus terverifikasi).
- Terapkan `firestore.rules` sebelum dipakai: salin ke Console → Firestore → Rules → Publish, atau `firebase deploy --only firestore:rules`.
- Keterbatasan: Commenter belum bisa menulis komentar ke cloud; dua orang yang mengedit base yang sama bersamaan akan memicu pemuatan ulang untuk salah satunya.

## Email undangan otomatis (opsional, EmailJS)
Tanpa pengaturan ini, aplikasi tetap menyiapkan pesan untuk dikirim manual (Gmail/aplikasi email/salin).

1. Daftar di https://www.emailjs.com (paket gratis: 200 email per bulan).
2. Email Services → Add New Service → Gmail. **Pakai akun Gmail khusus pengirim** (misalnya firetable.undangan@gmail.com), bukan email utama. Catat **Service ID**.
3. Email Templates → Create New Template:
   - To Email: `{{to_email}}`
   - From Name: `Firetable`
   - Reply To: `{{reply_to}}`
   - Subject: `Undangan bergabung ke workspace {{workspace_name}} di Firetable`
   - Content:
     ```
     Halo,

     {{inviter_name}} mengundang Anda ke workspace "{{workspace_name}}" di Firetable dengan peran {{role}}.

     Cara bergabung:
     1. Buka {{app_url}}
     2. Masuk atau daftar memakai email ini: {{to_email}} (verifikasi email jika diminta).
     3. Setelah masuk, klik Terima pada jendela "Undangan Workspace".

     Salam,
     Firetable
     ```
   Catat **Template ID**.
4. Account → General → salin **Public Key**.
5. Isi ketiganya di `public/js/email-config.js`, lalu unggah ulang ke GitHub.

Catatan keamanan: Public Key terlihat di browser. Siapa pun yang menyalinnya dapat memicu template ini dan memakai kuota serta akun pengirim Anda. Pembatasan domain di EmailJS baru tersedia di paket berbayar. Karena itu: pakai akun pengirim khusus, pantau kuota di dashboard EmailJS, dan buat Public Key baru jika ada penyalahgunaan. Untuk produksi besar, pakai Firebase Trigger Email (paket Blaze).

## Alamat per halaman
Aplikasi memakai alamat berbasis hash (`js/routing.js`), cocok untuk GitHub Pages:
`#/home`, `#/starred`, `#/shared`, `#/templates`, `#/analisis`, `#/workspace/ID`, `#/base/ID/TABEL`, `#/halaman/slug`.
Back/Forward dan refresh berfungsi. Tautan base hanya terbuka bagi anggota workspace yang sudah login.

## Tabel: tambah baris, simpan, undo/redo
- Tombol **+** di kiri bawah tabel menambah baris baru.
- **Ctrl+S** (Cmd+S di Mac) atau tombol *Simpan* menyimpan seketika ke cloud. Perubahan juga tersimpan otomatis.
- **Ctrl+Z** = Undo, **Ctrl+Y** / **Ctrl+Shift+Z** = Redo (atau tombol di bilah atas). Riwayat per base (maks. 40 langkah), dicatat otomatis di `js/editing.js`. Perubahan dari anggota lain tidak ikut di-undo.

## Logo
Berkas logo ada di `public/img/`: `logo-light.svg` (teks gelap, untuk latar terang), `logo-dark.svg` (teks putih, untuk latar gelap), `icon.svg` (ikon gradien, dipakai juga sebagai favicon dan di sidebar tabel), `icon-white.svg` (ikon putih untuk latar berwarna).

## Bahasa (English / Indonesia)
Bahasa bawaan adalah English. Tombol **EN | ID** (landing, beranda, halaman footer, sidebar tabel) mengganti bahasa dan pilihannya diingat di browser.
- `js/i18n.js`: mesin terjemahan (menerjemahkan teks statis dan teks buatan JavaScript secara otomatis).
- `js/i18n-dict.js` dan `js/i18n-footer.js`: kamus pasangan `[English, Indonesia]`. Untuk menambah teks baru, tambahkan satu pasangan di sini. Pola dengan `{0}`, `{1}` dipakai untuk teks yang berisi angka atau nama.
- Data buatan pengguna (nama base, tabel, kolom, isi sel) tidak diterjemahkan.

Pop-up Login/Create Account memakai kartu dua kolom (CSS `.auth-*` di styles.css, markup di `openAuthModal` pada js/field-modal.js). Ikon: img/icon-black.svg dan img/icon.svg.

Kolom nomor baris punya tombol ⋮ (atau klik kanan baris) untuk menu opsi: sisipkan atas/bawah, duplikat, terapkan template, perluas, komentar, salin URL, kirim, hapus (js/row-menu.js).

## Pilih banyak baris & kolom tambah
- Checkbox di kolom nomor (muncul saat hover/ada pilihan), Shift+klik untuk rentang, checkbox header untuk pilih semua.
- Bar aksi massal: Duplikat, Hapus, Batal pilih (Esc). Bisa di-Undo dengan Ctrl+Z.
- Klik kanan menu baris hanya muncul untuk baris yang dicentang.
- Tombol "+" di ujung kanan header untuk menambah kolom (khusus Creator).
- Seret baris: tahan pegangan ⋮⋮ lalu lepas di posisi baru (jika baris terpilih, semua baris terpilih ikut pindah). Bisa di-Undo.

## Profil pengguna
- Menu avatar → "Edit profile": nama lengkap, jabatan, nama tim, dan foto profil (dipotong persegi 160px, disimpan di dokumen pribadi `users/{uid}/appData/main`).
- Nama juga disinkronkan ke Firebase Auth (`displayName`). Kode ada di `js/profile.js`.

## Teams
- Tombol **Teams** (kiri "Invite Users") menampilkan kartu seluruh anggota workspace: foto, nama, role, jabatan, tim. Pemilik (Creator) selalu ikut; undangan pending tampil redup di akhir.
- Profil publik disimpan di `workspaces/{wsId}/profiles/{email}` (dibaca anggota aktif, ditulis pemiliknya). **Firestore Rules harus dipublikasikan ulang** (`firestore.rules` sudah diperbarui).
- Profil dipublikasikan otomatis saat login, saat menyimpan profil, dan saat Teams dibuka.

## Chat
- Tombol **Chat** (kanan "Teams") membuka ruang chat: pesan langsung 1-1 dan grup, tab **All** / **Group**.
- Hanya **Creator & Editor** yang melihat tombol dan isi chat; Commenter & Read only tidak bisa (dijaga juga di Firestore Rules).
- Dibatasi per workspace; hanya Creator yang bisa membuat/menghapus grup.
- Data: `workspaces/{wsId}/chats/{chatId}` dan `.../messages/{msgId}`. **Publikasikan ulang `firestore.rules`.**
- Ruang tim otomatis (`chats/all`): semua Creator & Editor workspace langsung masuk grup "<Workspace> Team" tanpa daftar anggota; jika role berubah, akses ikut berubah.
- Strip **Teams** di tab All: foto + nama semua anggota Creator/Editor, geser kiri/kanan (panah) bila lebih dari 5; ketuk untuk chat langsung.

## Nama workspace & base
- Hanya **Creator** yang dapat mengganti nama Workspace (ikon pensil di sidebar dan judul) dan nama Base.
- **Editor** dapat mengubah ikon & warna Base; kolom "Nama Base" tidak muncul untuk Editor. Dijaga juga di `firestore.rules` (nama base hanya bisa diubah Creator). **Publikasikan ulang rules.**

## Opsi select berwarna & urut kolom
- Edit kolom Single/Multiple select: toggle *Color-code options*, pilih warna per opsi, seret untuk mengurutkan, tombol *Alphabetize*. Mengganti nama opsi ikut mengubah nilai di semua baris.
- Header kolom ▾: urut A→Z / Z→A (angka 1→9, tanggal terlama→terbaru, dst; Attachment dan Button tidak bisa diurutkan) dan warna kolom (Creator). Urutan hanya berlaku di sesi pengguna itu.

## Toolbar tabel: Hide fields · Filter · Group · Sort · Color
Menggantikan dropdown Group/Filter lama (`js/view-tools.js`). Search tetap. Pengaturan tampilan disimpan per perangkat (localStorage), berlaku untuk semua role, dan tidak mengubah data di cloud.

## Google Drive backup (khusus Creator)
Hanya **Creator** workspace yang melihat tombol backup dan dapat menghubungkan akun Google. Setiap base disimpan sebagai satu Google Sheet (satu tab per tabel) di folder Drive "Firetable Backup". Scope: `drive.file` (hanya file yang dibuat Firetable). Token Google hanya ada di memori browser; setelah refresh/1 jam, Creator klik "Connect Google" lagi.

Pengaturan satu kali:
1. https://console.cloud.google.com → buat project (atau pakai yang ada).
2. APIs & Services → Library → aktifkan **Google Drive API** dan **Google Sheets API**.
3. APIs & Services → OAuth consent screen → External → isi nama aplikasi & email. Tambahkan scope `.../auth/drive.file`. Selama status Testing, tambahkan email Creator di Test users (atau tekan Publish app).
4. Credentials → Create credentials → OAuth client ID → Web application. Authorized JavaScript origins: `https://frogstudioku.github.io` (dan `http://localhost:8000` untuk uji lokal). Redirect URI tidak diperlukan.
5. Salin Client ID ke `js/gdrive-config.js` (`clientId`), upload, refresh.

## Peran kolom (Column role) - dasar Universal Analytics
Setiap kolom punya `role` yang diturunkan dari TIPE kolom (bukan dari nama): metric_money, metric_number, person, date, status, score, relation, category, general. Creator dapat mengoreksinya di Edit Kolom → "Column role" (disimpan pada field di dokumen base, jadi per tabel/base). Kode: `js/field-roles.js`.

## Dashboard analitik dinamis (per tabel)
Di layar Analytics, pilih satu tabel: indikator muncul otomatis sesuai PERAN kolom (js/field-roles.js) dan isi data (js/analytics-engine.js: `profileColumns`, `getIndicatorsForTable`, `analyzeTable`). Setiap kartu menjelaskan "muncul karena kolom apa". Creator dapat menghapus indikator (✕), memulihkannya (tombol Indicators), mengoreksi peran kolom dan memilih kolom sumber (Columns & roles). Pengaturan tersimpan pada tabel (`table.dashboard`) sehingga dibagikan ke anggota workspace. Pemilih tabel "Semua Tabel" tetap memakai tampilan lama.


## Dashboard dinamis: Semua Tabel + indikator tiket
- "Semua Tabel" kini memakai dashboard dinamis yang sama: ringkasan gabungan + satu bagian per tabel (tombol "Buka analitik tabel").
- Indikator baru: Masih terbuka, Dibatalkan (opsi status yang dihitung batal dapat diatur), Rata-rata durasi (hari kerja, tanggal mulai -> selesai), Total kolom Angka, Arus masuk vs selesai (per periode / kumulatif), Beban per orang ke-2, Daftar kategori (klik = filter silang), Pengerjaan terlama, Perlu ditindaklanjuti, Semua baris (urut Terbaru / Durasi / A-Z).
- Filter periode kini mendukung bulan tertentu. Klik nama orang/kategori memfilter semua indikator tabel itu.
- Perbaikan: teks seperti "Tiket 5" tidak lagi salah dibaca sebagai tanggal.


## Chat: notifikasi & centang baca
- Centang: ✓ abu-abu = terkirim, ✓✓ biru = sudah dibaca (grup/tim: biru bila semua anggota lain sudah membaca; tooltip menunjukkan "Read by n/m").
- Status baca disimpan di dokumen chat (`reads`, satu kunci per orang). **Republish `firestore.rules`** (aturan update chat bertambah satu cabang).
- Notifikasi pesan baru: badge angka di tombol Chat, toast (klik untuk membuka), judul tab "(n)", bunyi pendek, dan notifikasi browser saat tab tidak aktif (izin diminta saat tombol Chat diklik).

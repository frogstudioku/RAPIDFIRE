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

/* Pengaturan pengiriman email undangan otomatis (opsional). Kosongkan = hanya mode manual (Gmail/aplikasi email/salin). */
'use strict';

  // Isi tiga nilai ini dari dashboard EmailJS (https://www.emailjs.com). Ketiganya BUKAN rahasia
  // (tampil di browser), tetapi siapa pun yang menyalinnya bisa memakai kuota dan akun pengirim Anda.
  // Gunakan akun email pengirim khusus (bukan email utama Anda). Lihat README.
  const EMAILJS_CONFIG = {
    serviceId: "",
    templateId: "",
    publicKey: "",
    dailyLimitPerUser: 20      // batas kebiasaan di browser; bukan pengaman keamanan
  };

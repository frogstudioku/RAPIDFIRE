/* Pengaturan backup Google Drive. clientId BUKAN rahasia (tampil di browser), tetapi hanya domain yang
   Anda daftarkan di Google Cloud Console (Authorized JavaScript origins) yang dapat memakainya.
   Kosongkan = fitur backup menampilkan petunjuk pengaturan. Lihat README bagian "Backup Google Drive". */
'use strict';

  const GDRIVE_CONFIG = {
    clientId: "",
    folderName: "Firetable Backup"
  };

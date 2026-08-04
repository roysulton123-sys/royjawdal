/*
  KONFIGURASI FIREBASE
  =====================
  File ini menentukan apakah situs berjalan dalam:

  - MODE LOKAL  : data hanya tersimpan di browser masing-masing perangkat
                  (seperti versi offline). Ini adalah kondisi default file ini.
                  Cocok untuk dicoba dulu / demo cepat.

  - MODE ONLINE : data tersimpan di cloud (Firebase Firestore) dan otomatis
                  tersinkron ke SEMUA pengguna & perangkat secara real-time.
                  Ini yang dibutuhkan agar perubahan admin langsung terlihat
                  oleh semua orang yang membuka situs, di GitHub Pages maupun Netlify.

  CARA MENGAKTIFKAN MODE ONLINE (gratis, tanpa kartu kredit, ± 5 menit):
  1. Buka https://console.firebase.google.com lalu buat project baru.
  2. Di dashboard project: klik ikon Web "</>" untuk menambahkan Web App,
     beri nama bebas, lalu Firebase akan menampilkan objek "firebaseConfig".
  3. Salin nilai-nilainya ke object FIREBASE_CONFIG di bawah ini (ganti semua
     placeholder YOUR_xxx).
  4. Di menu kiri Firebase Console, buka "Build > Firestore Database" >
     "Create database" (mode production atau test, bebas — rules akan kita atur sendiri).
  5. Di menu kiri, buka "Build > Authentication" > tab "Sign-in method" >
     aktifkan provider "Anonymous". (Dipakai agar hanya admin yang login yang
     bisa menulis data, sesuai aturan keamanan di langkah 6).
  6. Di Firestore Database > tab "Rules", ganti isinya dengan aturan berikut,
     lalu klik "Publish":

        rules_version = '2';
        service cloud.firestore {
          match /databases/{database}/documents {
            match /bookings/{bookingId} {
              allow read: if true;
              allow write: if request.auth != null;
            }
          }
        }

  7. Simpan file ini, lalu deploy ulang ke GitHub Pages / Netlify.

  Selengkapnya ada di README.md.
*/

window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyBo7T9n1mhGKMU4mPlCRKWVy55krUoArwA",
  authDomain: "jadwalq-a9b73.firebaseapp.com",
  projectId: "jadwalq-a9b73",
  storageBucket: "jadwalq-a9b73.firebasestorage.app",
  messagingSenderId: "861575093599",
  appId: "1:861575093599:web:46e7c88215b08914a0eaea"
};

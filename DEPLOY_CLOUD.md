# Panduan Deploy Cloud GRATIS (Firebase + Vercel / Cloudflare Pages)

Dengan setup ini, **tidak ada program yang perlu dijalankan di laptop Anda** (cukup buka OBS saja). Anda bisa mengontrol teks, angka, dan timer dari HP dari mana saja (bahkan pakai kuota seluler / beda Wi-Fi), data tersimpan permanen, dan 100% **GRATIS**.

---

## Langkah 1: Buat Firebase Realtime Database (Gratis, Tanpa Kartu Kredit)

1. Buka [Firebase Console](https://console.firebase.google.com/) dan login dengan akun Google Anda.
2. Klik **Create a project** (misalnya beri nama `obs-text-studio`), matikan Google Analytics (opsional), lalu klik **Create project**.
3. Di menu sebelah kiri, klik **Build → Realtime Database** → klik **Create Database**.
4. Pilih lokasi terdekat (**Singapore `asia-southeast1`**) → pilih **Start in test mode** → klik **Enable**.
5. Buka tab **Rules** di Realtime Database, lalu ganti isinya dengan isi file `firebase-rules.json` dari proyek ini, kemudian klik **Publish**.
6. Salin **Database URL** Anda (tampak di atas tab Data, contoh: `https://obs-text-studio-default-rtdb.asia-southeast1.firebasedatabase.app`).
7. Klik ikon gerigi (**Project Settings**) di pojok kiri atas → gulir ke **Your apps** → klik ikon Web **`</>`** → beri nama `obs-web` → klik **Register app**.
8. Salin nilai `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`, dan `databaseURL`.

---

## Langkah 2: Tempel Konfigurasi ke `public/config.js`

Buka file `public/config.js` dan isi nilai dari Langkah 1:

```js
window.OBS_CLOUD_CONFIG = {
  apiKey: 'AIzaSy...',
  authDomain: 'obs-text-studio.firebaseapp.com',
  databaseURL: 'https://obs-text-studio-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'obs-text-studio',
  storageBucket: 'obs-text-studio.firebasestorage.app',
  messagingSenderId: '1234567890',
  appId: '1:1234567890:web:abcdef123456',
};
```

---

## Langkah 3: Deploy Gratis ke Cloudflare Pages atau Vercel

### Cara A: Cloudflare Pages (Paling Cepat — Tinggal Drag & Drop!)
1. Buka [Cloudflare Dashboard](https://dash.cloudflare.com/) (daftar gratis).
2. Pilih menu **Workers & Pages → Create → Pages → Direct Upload**.
3. Beri nama proyek (misalnya `obs-studio-saya`).
4. **Drag & drop folder `public`** dari `obs-text-studio` ke area upload → klik **Deploy site**.
5. Selesai! Anda akan langsung mendapat link permanen seperti `https://obs-studio-saya.pages.dev`.

### Cara B: Vercel (via GitHub atau CLI)
1. Upload folder proyek `obs-text-studio` ke repository GitHub Anda.
2. Buka [vercel.com](https://vercel.com/) → **Add New Project** → pilih repo tersebut → klik **Deploy**.
3. File `vercel.json` sudah otomatis mengarahkan output ke folder `public/`.

---

## Langkah 4: Pasang di OBS & Kontrol dari HP

1. Buka link website Anda (misalnya `https://obs-studio-saya.pages.dev`).
2. Buka tab **OBS & HP**:
   - Pastikan badge di kanan atas bertuliskan **`CLOUD FIREBASE`**.
   - *(Disarankan)* Atur **Kode Room** sesuai keinginan (misal `live-utama`) dan pasang **PIN Keamanan Room** agar orang lain tidak bisa mengubah teks OBS Anda.
   - Salin **URL OBS Browser Source** (`https://.../overlay.html?room=live-utama`) dan tempel ke **Sources → Browser** di OBS Studio.
   - **Scan QR Code** pakai kamera HP Anda untuk langsung membuka panel kontrol!
3. Tutup tab browser di laptop — sekarang laptop Anda hanya menjalankan OBS!

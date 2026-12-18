# OBS Text & Counter Studio

Sistem teks & counter angka untuk **OBS Studio** dengan kostumisasi lengkap (font Google Fonts, warna solid/gradasi, stroke/outline, drop shadow, neon glow, kotak background, animasi angka, preset 1-klik, dan drag & drop kanvas) yang dapat dikontrol langsung dari **HP** melalui Wi-Fi lokal.

## Cara Menjalankan
1. Klik dua kali file **`MULAI.bat`** (atau jalankan `node server.js` di terminal).
2. Browser di PC akan otomatis terbuka ke `http://localhost:3456`.

## Cara Memasang di OBS Studio
1. Di OBS, klik **`+`** pada panel **Sources** → pilih **Browser**.
2. Isi **URL** dengan: `http://localhost:3456/overlay`
3. Atur **Width** = `1920` dan **Height** = `1080` (sesuai pengaturan kanvas di tab **OBS & HP**).
4. Klik **OK**. Background otomatis transparan!
   - *Opsional*: Jika ingin memisahkan tiap teks/angka ke Browser Source berbeda di OBS, salin link per-item di tab **OBS & HP**.

## Cara Kontrol dari HP
1. Pastikan HP dan PC terhubung ke **Wi-Fi yang sama**.
2. Di PC, buka tab **OBS & HP**, lalu **scan QR Code** pakai kamera HP (atau ketik alamat `http://<IP-PC>:3456` di browser HP).
3. Jika HP tidak bisa mengakses saat pertama kali, pastikan **Windows Firewall** mengizinkan Node.js pada jaringan Private.

## Fitur Utama
- **Bebas tambah banyak Teks & Counter Angka** tanpa batas.
- **Tombol 1-klik ramah HP**: `+1`, `-1`, `+5`, `-5`, `Reset`, ketik angka manual, serta nilai step yang bisa diubah sesuai kebutuhan.
- **Kostumisasi Teks Lengkap**: 22+ Google Fonts + input font Google kustom, ukuran, ketebalan, italic, uppercase, jarak huruf, rotasi, warna solid & gradasi 2 warna, stroke/outline luar, drop shadow, neon glow, dan kotak background (dengan efek kaca/blur).
- **Preset Gaya 1-Klik**: 5 preset bawaan (*Esports Neon*, *Gaming Gold*, *Minimalist Glass*, *Retro Pixel*, *Clean Broadcast*) + bisa simpan gaya buatan sendiri.
- **Kanvas Drag & Drop**: Geser posisi teks/angka langsung dengan jari (HP) atau mouse (PC), lengkap dengan garis bantu tengah (*snap-to-center*).
- **Animasi Angka**: Pop, Bounce, Slide, Flip 3D, Glow Pulse, dan Shake saat angka berubah.
- **Timer & Stopwatch**: Hitung mundur (*Countdown*) maupun *Stopwatch* yang tersinkronisasi antara HP dan OBS, lengkap dengan tombol Mulai/Jeda, Reset, `-1m`, `+1m`, `+10d`, dan teks kustom saat waktu habis.
- **Efek Suara (Sound Effects)**: 6 pilihan suara bawaan (*Coin*, *Pop*, *Arcade*, *Turun*, *Alarm*, *Peluit*) tanpa file MP3 tambahan, dengan pengaturan volume global di tab **OBS & HP**.
- **Hotkey Keyboard (PC)**: Rekam tombol pintas keyboard (misalnya `F1`, `Alt+1`, `NumpadAdd`) untuk tiap item agar bisa mengubah skor, mulai/jeda timer, atau sembunyikan teks cukup dari keyboard PC.
- **Show / Hide terpisah** untuk setiap teks/angka/timer, dan seluruh data tersimpan otomatis di `data/state.json`.

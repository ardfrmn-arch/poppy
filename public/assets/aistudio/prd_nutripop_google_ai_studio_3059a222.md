# Product Requirements Document (PRD): NutriPop — Aplikasi Pendamping Diet Personal untuk Poppy

**Versi:** 1.0  
**Target Platform:** Google AI Studio (Build / Web App Deployment ke Cloud Run & Mobile PWA)  
**Target Pengguna Utama:** Poppy (wanita muda dengan jadwal harian padat, membutuhkan panduan diet praktis, hemat, lokal Indonesia, dan terukur)  
**Tanggal:** 8 Desember 2026

## 1. Ringkasan Produk & Tujuan

**NutriPop** adalah aplikasi web *mobile-first* yang dibangun dan dideploy melalui **Google AI Studio** untuk membantu Poppy menjalani program diet secara sehat, konsisten, dan fleksibel. Aplikasi ini menggabungkan informasi edukasi diet, katalog pilihan menu lokal Indonesia (masak sendiri, beli di warteg, dan tanpa kompor), kalkulator serta simulator "what-if" kalori secara *real-time*, pelacakan progres harian/mingguan, serta fitur asisten gizi berbasis **Gemini API (`@google/genai`)**.

### Tujuan Utama
1. Menyediakan target kalori dan makronutrisi yang akurat namun aman (batas minimal otomatis 1.200 kkal/hari untuk wanita).
2. Memudahkan pemilihan menu harian melalui banyak opsi makanan lokal Indonesia beserta fitur tukar menu 1-klik (*1-Tap Swap*).
3. Memberikan simulasi interaktif agar pengguna langsung memahami dampak perubahan defisit kalori, porsi makan, atau olahraga terhadap estimasi waktu pencapaian target berat badan.
4. Berjalan ringan tanpa perlu setup backend/database eksternal (*zero-backend architecture*) agar langsung siap pakai dan mudah dideploy lewat Google AI Studio.

## 2. Arsitektur Teknis Khusus Google AI Studio

Agar aplikasi dapat dibangun, diuji, dan langsung dideploy melalui **Google AI Studio Build** tanpa konflik infrastruktur server:

| Lapisan | Teknologi / Pendekatan | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Framework UI** | React 19 + TypeScript + Vite | Standar native di Google AI Studio Build, cepat dan *type-safe* |
| **Styling & Ikon** | Tailwind CSS + Lucide React | Tampilan bersih, modern, responsif di layar HP (390px) hingga desktop |
| **Visualisasi Grafik** | Recharts | Ringan untuk grafik proyeksi berat badan, tren mingguan, dan proporsi makro |
| **Integrasi AI** | `@google/genai` (`gemini-2.5-flash`) | Untuk fitur *AI Diet Assistant*, rekomendasi tukar menu otomatis, dan estimasi kalori dari foto makanan |
| **Penyimpanan Data** | Browser `localStorage` + Ekspor/Impor JSON | *Zero-backend*, data tersimpan otomatis di HP Poppy, bisa dibackup/dipindah kapan saja |
| **Akses Mobile** | Web App responsif (dukungan *Add to Home Screen*) | Poppy cukup membuka link hasil deploy di browser HP dan menyimpannya ke layar utama |

### Aturan Keamanan API Key (Google AI Studio)
- Gunakan environment variable standar AI Studio (`process.env.API_KEY` atau `import.meta.env.VITE_GEMINI_API_KEY` sesuai runtime AI Studio) dan jangan pernah menulis API key secara *hardcode* di dalam source code.
- Semua fitur inti (kalkulator, simulator, katalog menu, tracker harian, dan grafik progres) **harus tetap berjalan 100% offline/lokal** meskipun fitur AI sedang tidak dipanggil.

## 3. Spesifikasi Fitur Inti (Functional Requirements)

### 3.1 Onboarding & Profil Tubuh
- **Input Profil:** Nama panggilan (default: `Poppy`), Berat Badan Awal (kg), Target Berat Badan (kg), Tinggi Badan (cm), Usia (tahun), Tingkat Aktivitas (`Ringan: 1.375`, `Sedang: 1.55`, `Aktif: 1.725`), Preferensi Masak (`Masak Sendiri`, `Beli Luar/Warteg`, `Campuran`), dan Alergi/Pantangan (mis. seafood, susu, kacang).
- **Profil Default Ilustratif (sebelum diisi):** Wanita, 20 tahun, TB 158 cm, BB 62 kg, Target 55 kg, Aktivitas Sedang, Defisit 400 kkal/hari (pengguna langsung diminta menyesuaikan saat pertama membuka aplikasi).
- **Perhitungan Otomatis (Mifflin-St Jeor Wanita):**
  - `BMR = (10 × berat_kg) + (6.25 × tinggi_cm) - (5 × usia) - 161`
  - `TDEE = BMR × faktor_aktivitas`
  - `Target_Kalori = max(1200, round(TDEE - defisit_harian))`
  - `Defisit_Aktual = max(0, TDEE - Target_Kalori)`
  - `Estimasi_Turun_Per_Minggu = (Defisit_Aktual × 7) / 7700`
  - `Estimasi_Minggu = ceil((berat_awal - target_berat) / Estimasi_Turun_Per_Minggu)`
  - `Makro Default`: Protein 30% (`kalori × 0.30 / 4` gram), Karbohidrat 45% (`kalori × 0.45 / 4` gram), Lemak 25% (`kalori × 0.25 / 9` gram).

### 3.2 Simulator Diet Interaktif ("What-If Engine")
- **Slider Kontrol Real-Time:**
  - Berat Badan Awal (40–100 kg), Target Berat Badan (38–95 kg), Tinggi Badan (140–185 cm), Defisit Harian (200–600 kkal/hari), dan Frekuensi Olahraga Tambahan (0–6 sesi/minggu, estimasi +150–250 kkal terbakar per sesi).
- **Grafik Proyeksi Berat Badan (Recharts LineChart):**
  - Menampilkan kurva penurunan berat badan dari Minggu 0 hingga mencapai Target BB.
  - Menampilkan perbandingan 2 garis: **Proyeksi Defisit Saat Ini** vs. **Proyeksi Jika Tambah Olahraga Rutin**.
- **Simulasi Cepat "Tukar Kalori / Cheat Meal":**
  - Pengguna memilih item populer (contoh: *Es Kopi Susu Gula Aren 280 kkal*, *Gorengan 2 pcs 260 kkal*, *Mie Instan 380 kkal*) dan melihat ekuivalen penyesuaiannya secara instan (misal: kurangi nasi 1/2 porsi + jalan cepat 35 menit).

### 3.3 Bank Menu Multi-Pilihan & Perencana 7 Hari
- **Katalog Minimal 40 Menu Lokal Indonesia** yang dibagi dalam 4 slot (`Sarapan`, `Makan Siang`, `Makan Malam`, `Camilan`) dan 3 mode persiapan (`Masak Cepat <15 mnt`, `Beli Warteg/Luar`, `Tanpa Kompor`).
- **Filter & Pencarian:** Filter berdasarkan slot waktu, mode persiapan, tag (`Tinggi Protein`, `Hemat <Rp15rb`, `Rendah Karbo`), dan pencarian nama bahan/menu.
- **Generator Jadwal 7 Hari & 1-Tap Swap:**
  - Menghasilkan rencana makan Senin–Minggu yang total kalorinya mendekati `Target_Kalori` (±100 kkal).
  - Tombol **"Tukar Menu"** pada setiap slot makan untuk mengganti menu dengan alternatif berkalori setara (±50 kkal) tanpa merusak target harian.
- **Checklist Belanja Mingguan Otomatis:**
  - Menggabungkan seluruh bahan dari jadwal menu 7 hari aktif menjadi daftar belanja terkategori (`Protein`, `Karbo & Sayur`, `Buah & Camilan`, `Bumbu Dasar`) yang bisa dicentang.

### 3.4 Asisten AI Gizi & Scan Foto Makanan (`@google/genai`)
- **Analisis Foto Makanan (Multimodal):** Pengguna mengunggah atau memotret piring makanannya, lalu `gemini-2.5-flash` mengembalikan estimasi nama makanan, perkiraan kalori, protein, karbohidrat, lemak, dan 1 saran singkat untuk menyeimbangkan porsi (dengan opsi edit manual sebelum disimpan ke log harian).
- **Tanya Jawab Diet & Generator Menu Darurat:** Pengguna mengetik bahan yang ada di kulkas atau kondisi saat itu (mis. *"Lagi di kantin cuma ada soto, pecel, sama ayam geprek, pilih mana?"*) dan AI memberikan rekomendasi praktis sesuai sisa kalori harian Poppy.

### 3.5 Pusat Informasi & Edukasi Diet Ringkas
- **Panduan Visual Isi Piringku:** Ilustrasi proporsi 1/2 sayur, 1/4 protein, 1/4 karbohidrat kompleks.
- **Kartu Perbandingan Food Swap:** Tabel/kartu interaktif membandingkan pilihan tinggi kalori vs. alternatif lebih ramah diet (minuman, camilan, olahan ayam/ikan, saus).
- **Panduan Makan di Warteg & Mitos vs. Fakta:** Ringkasan padat yang mudah dibaca kurang dari 2 menit.

### 3.6 Tracker Harian & Evaluasi Mingguan
- **Dashboard "Hari Ini":** Progress ring kalori terpakai vs. sisa kalori, progress bar Protein/Karbo/Lemak, quick-log menu dari rencana hari ini, dan tombol `+1 Gelas (250 ml)` untuk target hidrasi 2.000–2.500 ml/hari.
- **Checklist Olahraga Mingguan:** Jadwal 4 hari aktif (2 latihan kekuatan *bodyweight* 25–30 menit, 2 kardio jalan cepat/low-impact 30 menit) + 3 hari istirahat aktif/penuh.
- **Log Berat Badan & Lingkar Pinggang:** Input mingguan dengan grafik tren Recharts agar pengguna fokus pada penurunan rata-rata mingguan, bukan fluktuasi air harian.

## 4. Desain UI/UX & Navigasi

- **Layout:** Mobile-first container (`max-w-md mx-auto` pada tampilan desktop dengan tampilan kartu rapi, *full-width* mulus di layar HP).
- **Navigasi Bottom Tab Bar (5 Tab Utama):**
  1. `Hari Ini` — Ringkasan kalori, makro, air minum, dan menu hari ini.
  2. `Menu` — Katalog 40+ menu lokal, perencana 7 hari, tombol swap, dan checklist belanja.
  3. `Simulasi` — Kalkulator TDEE/BMR, slider defisit, grafik proyeksi, dan simulator *cheat meal*.
  4. `AI & Info` — Scan foto makanan, tanya AI gizi, panduan *Isi Piringku*, dan *Food Swap*.
  5. `Progres` — Grafik tren berat badan, lingkar pinggang, jadwal olahraga, dan pengaturan profil/backup JSON.
- **Palet Warna (Fresh & Calming):**
  - Latar utama: `#F8FAF8` (putih hangat kehijauan) / permukaan kartu `#FFFFFF`
  - Aksen primer: `#2E7D5B` (*sage/emerald* lembut untuk progres sehat & CTA utama)
  - Aksen sekunder: `#E8F3EE` (container aktif), `#D97742` (aksen hangat untuk protein/peringatan lembut), `#4A6FA5` (hidrasi/air)
  - Teks: `#1A202C` (primer), `#64748B` (sekunder)
- **Tipografi & Interaksi:** Font sans-serif bersih (`Plus Jakarta Sans` atau `Inter`), `tabular-nums` pada semua angka kalori/gram/kg, transisi halus, dan bahasa Indonesia yang suportif tanpa kalimat menghakimi.

## 5. Struktur Data TypeScript & Penyimpanan Lokal

Gunakan kunci `localStorage` terpusat `nutripop_state_v1` dengan struktur TypeScript berikut:

```typescript
export type ActivityLevel = 'light' | 'moderate' | 'active';
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type PrepMode = 'cook' | 'warteg' | 'no_cook';

export interface UserProfile {
  name: string;
  age: number;
  heightCm: number;
  startWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  dailyDeficitKcal: number;
  prepPreference: PrepMode | 'mixed';
  allergies: string[];
  dailyWaterTargetMl: number;
}

export interface MenuItem {
  id: string;
  name: string;
  slot: MealSlot;
  prepMode: PrepMode;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  estPriceIdr: number;
  prepMinutes: number;
  tags: string[];
  ingredients: string[];
  tips: string;
}

export interface WeeklyPlan {
  // key: 'senin' | 'selasa' | 'rabu' | 'kamis' | 'jumat' | 'sabtu' | 'minggu'
  days: Record<string, Record<MealSlot, string>>; // value = MenuItem.id
  checkedGroceries: Record<string, boolean>;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  loggedMeals: Array<{
    id: string;
    name: string;
    slot: MealSlot;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }>;
  waterMl: number;
  workoutDone: boolean;
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
  waistCm?: number;
}
```

## 6. Contoh Seed Data Menu Lokal (Minimal 40 Item di Implementasi)

Saat membangun di Google AI Studio, instruksikan model untuk menghasilkan array `SEED_MENUS` minimal 40 menu Indonesia yang merata di seluruh slot dan mode persiapan. Contoh 8 item referensi:

| Menu | Slot | Mode | Kalori | Protein | Karbo | Lemak | Estimasi Biaya |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| 2 Telur Rebus + 1 Roti Gandum | Sarapan | Tanpa Kompor | 260 kkal | 16 g | 22 g | 11 g | Rp8.000 |
| Oatmeal 40 g + Pepaya + Susu Low Fat | Sarapan | Tanpa Kompor | 290 kkal | 10 g | 48 g | 6 g | Rp10.000 |
| Nasi 1 Kepal + Ayam Panggang + Tumis Kangkung + Tempe | Makan Siang | Warteg | 510 kkal | 36 g | 56 g | 14 g | Rp16.000 |
| Nasi 1 Kepal + Ikan Kembung Bakar + Sayur Bayam | Makan Siang | Warteg | 490 kkal | 34 g | 54 g | 13 g | Rp15.000 |
| Tumis Dada Ayam Brokoli + Nasi 1/2 Kepal | Makan Malam | Masak Cepat | 390 kkal | 38 g | 36 g | 9 g | Rp15.000 |
| Sup Ayam Bening + Wortel + Tahu Kukus | Makan Malam | Masak Cepat | 320 kkal | 28 g | 24 g | 11 g | Rp12.000 |
| Gado-Gado / Pecel (Bumbu Pisah 2 sdm) + Telur Rebus | Makan Malam | Warteg | 370 kkal | 18 g | 34 g | 17 g | Rp14.000 |
| Pisang Sedang / 100 g Edamame Rebus | Camilan | Tanpa Kompor | 120 kkal | 9 g | 18 g | 3 g | Rp6.000 |

## 7. Referensi Repo Open-Source GitHub (Inspirasi UI/UX & Pola Fitur)

Jika ingin mengadopsi komponen, struktur, atau ide fitur tambahan dari proyek open-source:

- [jeelimm/nutriplan](https://github.com/jeelimm/nutriplan) — Next.js + Tailwind + Zustand; referensi terbaik untuk *onboarding* komposisi tubuh, preset budget, rotasi menu 7 hari, *macro progress bar*, dan daftar belanja.
- [victoriacarbonell/nutri-app](https://github.com/victoriacarbonell/nutri-app) — React + Vite + Tailwind + shadcn/ui; referensi terbaik untuk tampilan PWA *mobile-first*, grafik lingkar tubuh, dan analisis foto makanan.
- [CodeWithCJ/SparkyFitness](https://github.com/CodeWithCJ/SparkyFitness) — Referensi fitur tracking lengkap (makanan, air, olahraga, kesehatan).
- [simonoppowa/OpenNutriTracker](https://github.com/simonoppowa/OpenNutriTracker) — Referensi UX ramah pengguna tanpa *streak guilt* dan sitasi rumus gizi (WHO/IOM).
- [pkirilin/food-diary](https://github.com/pkirilin/food-diary) — Referensi desain minimalis dengan pengenalan foto makanan AI.

## 8. Rencana Pengembangan & Deploy di Google AI Studio

### Tahap 1: Inisialisasi & Build MVP di Google AI Studio (Hari 1–2)
1. Buka **Google AI Studio → Build** dan unggah atau tempel file PRD `.md` ini sebagai spesifikasi utama.
2. Minta AI Studio membangun seluruh aplikasi dalam struktur modular (`src/data/menus.ts`, `src/utils/nutrition.ts`, `src/services/gemini.ts`, dan komponen per tab).
3. Verifikasi di preview mobile (lebar 390px) bahwa seluruh kalkulator, slider, grafik proyeksi Recharts, katalog 40+ menu, dan tombol *1-Tap Swap* berfungsi mulus tanpa error konsol.

### Tahap 2: Integrasi Fitur AI & Penyempurnaan UX (Hari 3–4)
1. Uji fitur **Scan Foto Makanan** dan **Asisten AI Diet** menggunakan `gemini-2.5-flash` dengan prompt berbahasa Indonesia yang terstruktur (output JSON tervalidasi untuk estimasi kalori/makro).
2. Pastikan fitur **Ekspor / Impor Data JSON** di tab Progres bekerja agar data Poppy aman jika ganti browser atau perangkat.
3. Lakukan *polish* responsivitas mobile, kontras warna, dan validasi input (mencegah nilai negatif, target berat ekstrem, atau kalori di bawah 1.200 kkal).

### Tahap 3: Deploy & Uji Pakai oleh Poppy (Hari 5–7)
1. Klik **Deploy** di Google AI Studio (Cloud Run / AI Studio App Hosting) untuk mendapatkan URL HTTPS publik yang stabil.
2. Bagikan URL ke Poppy dan bantu pasang ke layar utama HP (*Add to Home Screen*) agar terbuka seperti aplikasi native.
3. Evaluasi selama 7 hari pemakaian pertama untuk menambah menu favorit lokal Poppy atau menyederhanakan alur *quick log* yang paling sering dipakai.

## 9. Acceptance Criteria (Checklist Sebelum Rilis)

- [ ] Kalkulator BMR/TDEE dan batas aman ≥ 1.200 kkal terhitung akurat saat slider diubah.
- [ ] Grafik proyeksi berat badan di tab Simulasi langsung berubah *real-time* saat defisit atau olahraga diubah.
- [ ] Tersedia minimal 40 menu lokal Indonesia dengan filter (`Masak Cepat`, `Warteg`, `Tanpa Kompor`) dan tombol **Tukar Menu** berfungsi.
- [ ] Checklist belanja otomatis tersusun dari jadwal menu 7 hari dan status centangnya tersimpan di `localStorage`.
- [ ] Fitur AI (`@google/genai`) mampu menganalisis foto makanan dan menjawab pertanyaan menu secara kontekstual sesuai sisa kalori harian.
- [ ] Tampilan bersih dan bebas *horizontal scroll* pada layar HP 390px, serta memiliki fitur backup/restore JSON.

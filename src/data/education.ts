import { WorkoutItem } from '../types';

export interface FoodSwapCard {
  id: string;
  category: 'Minuman' | 'Camilan' | 'Olahan Protein' | 'Saus & Karbo';
  highCalName: string;
  highCalKcal: number;
  highCalNote: string;
  betterName: string;
  betterKcal: number;
  betterNote: string;
  savedKcal: number;
}

export interface CheatMealPreset {
  id: string;
  name: string;
  calories: number;
  portionDesc: string;
}

export interface MythFactItem {
  id: string;
  myth: string;
  fact: string;
  practicalTip: string;
}

export const FOOD_SWAPS: FoodSwapCard[] = [
  {
    id: 'swap-1',
    category: 'Minuman',
    highCalName: 'Es Kopi Susu Gula Aren Regular',
    highCalKcal: 280,
    highCalNote: 'Krimer kental + sirup gula aren 30ml',
    betterName: 'Iced Americano / Kopi Susu Low Fat Less Sugar',
    betterKcal: 95,
    betterNote: 'Susu segar low fat + gula 25%',
    savedKcal: 185,
  },
  {
    id: 'swap-2',
    category: 'Minuman',
    highCalName: 'Boba Milk Tea Normal Sugar',
    highCalKcal: 380,
    highCalNote: 'Tepung tapioka boba + krimer manis',
    betterName: 'Es Teh Tawar Lemon / Oolong Tea Less Sugar + Aloe Vera',
    betterKcal: 70,
    betterNote: 'Segar tanpa lonjakan gula darah',
    savedKcal: 310,
  },
  {
    id: 'swap-3',
    category: 'Camilan',
    highCalName: 'Gorengan Bakwan & Risoles (3 pcs)',
    highCalKcal: 390,
    highCalNote: 'Tepung menyerap banyak minyak goreng',
    betterName: 'Edamame Rebus 100g + 1 Telur Rebus',
    betterKcal: 195,
    betterNote: 'Tinggi protein & serat, kenyang 3x lebih lama',
    savedKcal: 195,
  },
  {
    id: 'swap-4',
    category: 'Camilan',
    highCalName: 'Keripik Singkong / Seblak Kerupuk Pedas',
    highCalKcal: 360,
    highCalNote: 'Karbohidrat olahan & minyak tinggi, minim protein',
    betterName: 'Rujak Buah Potong Segar / Tahu Kukus Pedas Limau',
    betterKcal: 130,
    betterNote: 'Tetap pedas segar dengan kalori sepertiganya',
    savedKcal: 230,
  },
  {
    id: 'swap-5',
    category: 'Olahan Protein',
    highCalName: 'Ayam Geprek Crispy Tepung Tebal + Minyak Sambal',
    highCalKcal: 480,
    highCalNote: 'Lapisan tepung crispy & siraman minyak panas',
    betterName: 'Dada Ayam Bakar / Panggang + Sambal Ulek Segar',
    betterKcal: 240,
    betterNote: 'Protein sama tingginya (35g), separuh kalorinya',
    savedKcal: 240,
  },
  {
    id: 'swap-6',
    category: 'Olahan Protein',
    highCalName: 'Ikan Lele Goreng Kering + Kremesan',
    highCalKcal: 340,
    highCalNote: 'Kremesan tepung menambah ~120 kkal lemak',
    betterName: 'Ikan Kembung Bakar / Pepes Tongkol',
    betterKcal: 180,
    betterNote: 'Kaya Omega-3 dan bebas minyak goreng berlebih',
    savedKcal: 160,
  },
  {
    id: 'swap-7',
    category: 'Saus & Karbo',
    highCalName: 'Bumbu Kacang Siram Penuh (5 sdm) + Kerupuk',
    highCalKcal: 320,
    highCalNote: 'Kacang goreng + gula merah + kerupuk minyak',
    betterName: 'Bumbu Kacang Pisah (2 sdm) + Ekstra Telur Rebus',
    betterKcal: 165,
    betterNote: 'Tetap nikmat dengan tambahan protein 7g',
    savedKcal: 155,
  },
  {
    id: 'swap-8',
    category: 'Saus & Karbo',
    highCalName: 'Nasi Putih Penuh + Mie Goreng + Bihun (Triple Karbo)',
    highCalKcal: 460,
    highCalNote: 'Kombinasi warteg klasik yang menumpuk karbohidrat',
    betterName: 'Nasi 1 Kepal + Sayur Hijau 2 Porsi + Tempe',
    betterKcal: 260,
    betterNote: 'Volume piring tetap penuh namun gula darah stabil',
    savedKcal: 200,
  },
];

export const CHEAT_MEAL_PRESETS: CheatMealPreset[] = [
  {
    id: 'cheat-kopi',
    name: 'Es Kopi Susu Gula Aren',
    calories: 280,
    portionDesc: '1 cup regular (16 oz)',
  },
  {
    id: 'cheat-gorengan',
    name: 'Gorengan 2 pcs (Bakwan/Tahu Isi)',
    calories: 260,
    portionDesc: '2 potong ukuran sedang',
  },
  {
    id: 'cheat-mie',
    name: 'Mie Instan + Telur',
    calories: 450,
    portionDesc: '1 bungkus mie goreng + 1 telur',
  },
  {
    id: 'cheat-martabak',
    name: 'Martabak Manis 2 Potong',
    calories: 420,
    portionDesc: '2 potong cokelat keju kacang',
  },
  {
    id: 'cheat-boba',
    name: 'Boba Milk Tea',
    calories: 350,
    portionDesc: '1 cup medium dengan boba',
  },
];

export const WARTEG_TIPS: Array<{ title: string; detail: string }> = [
  {
    title: '1. Rumus Nasi 1 Kepal Tangan',
    detail: 'Pesan "nasi setengah" atau seukuran 1 kepalan tanganmu (~100–120g = ~150 kkal). Kamu langsung hemat 150 kkal dibanding porsi standar warteg.',
  },
  {
    title: '2. Hindari Jebakan "Triple Karbo"',
    detail: 'Jangan gabungkan nasi putih dengan mie goreng, bihun, perkedel kentang, dan kerupuk dalam satu piring. Pilih 1 sumber karbohidrat utama saja.',
  },
  {
    title: '3. Prioritaskan Lauk Bakar, Pepes, atau Rebus',
    detail: 'Pilih ayam bakar/panggang (bagian dada), pepes ikan/tahu, telur rebus, atau soto/sop bening dibanding lauk berbalut tepung tebal atau kuah santan pekat.',
  },
  {
    title: '4. Tiriskan Kuah Minyak Tumisan',
    detail: 'Sayur tumis kangkung, capcay, atau buncis di warteg sangat bagus untuk serat—cukup minta diambil bagian atasnya tanpa menyiram minyak di dasar wadah.',
  },
  {
    title: '5. Gandakan Protein & Sayur Hijau',
    detail: 'Kombinasikan 1 protein hewani (ayam/ikan/telur) + 1 protein nabati (tempe/tahu) agar kenyang tahan lama sampai malam tanpa tergoda jajan.',
  },
];

export const MYTH_FACTS: MythFactItem[] = [
  {
    id: 'mf-1',
    myth: 'Makan malam lewat jam 7 malam otomatis bikin gemuk.',
    fact: 'Tubuh tidak punya jam malam yang mengubah makanan jadi lemak. Yang menentukan naik/turun berat badan adalah total kalori harian vs. TDEE.',
    practicalTip: 'Jika pulang malam, pilih makan malam tinggi protein & sayur dengan porsi karbohidrat 1/2 kepal.',
  },
  {
    id: 'mf-2',
    myth: 'Harus berhenti makan nasi putih sama sekali supaya kurus.',
    fact: 'Nasi putih tetap aman untuk diet selama porsinya terkontrol (1 kepal per makan) dan didampingi protein serta serat sayuran.',
    practicalTip: 'Urutan makan: habiskan sayur dan protein dulu, baru nasi terakhir agar gula darah lebih stabil.',
  },
  {
    id: 'mf-3',
    myth: 'Semakin ekstrem defisit kalori (<1.000 kkal/hari), semakin bagus hasilnya.',
    fact: 'Kalori di bawah 1.200 kkal pada wanita memicu kelelahan, rontok rambut, gangguan hormon, dan efek yoyo (berat cepat naik kembali).',
    practicalTip: 'NutriPop menjaga batas aman minimal 1.200 kkal/hari dengan defisit moderat 300–500 kkal.',
  },
  {
    id: 'mf-4',
    myth: 'Kalau timbangan naik 0,5 kg besok pagi setelah makan agak asin, berarti lemak bertambah.',
    fact: 'Untuk naik 0,5 kg lemak murni dibutuhkan surplus ~3.850 kkal! Kenaikan harian biasanya hanya retensi air sementara dari natrium/garam atau siklus bulanan.',
    practicalTip: 'Fokus pada tren rata-rata mingguan di tab Progres, bukan angka harian semata.',
  },
];

export const WEEKLY_WORKOUT_PLAN: WorkoutItem[] = [
  {
    id: 'wo-senin',
    dayKey: 'senin',
    dayLabel: 'Senin',
    title: 'Bodyweight Strength A (Lower & Core)',
    type: 'strength',
    durationMinutes: 25,
    caloriesBurnedEst: 180,
    description: '3 set: Squat 15x, Glute Bridge 15x, Reverse Lunge 10x/kaki, Plank 30 detik.',
  },
  {
    id: 'wo-selasa',
    dayKey: 'selasa',
    dayLabel: 'Selasa',
    title: 'Kardio Jalan Cepat (Brisk Walk)',
    type: 'cardio',
    durationMinutes: 30,
    caloriesBurnedEst: 190,
    description: 'Jalan cepat kontinyu 30 menit (target 3.500–4.500 langkah) sambil dengar musik/podcast.',
  },
  {
    id: 'wo-rabu',
    dayKey: 'rabu',
    dayLabel: 'Rabu',
    title: 'Istirahat Aktif & Peregangan',
    type: 'rest',
    durationMinutes: 15,
    caloriesBurnedEst: 60,
    description: 'Peregangan ringan 10–15 menit dan fokus pemenuhan air minum 2.250 ml.',
  },
  {
    id: 'wo-kamis',
    dayKey: 'kamis',
    dayLabel: 'Kamis',
    title: 'Bodyweight Strength B (Upper & Full Body)',
    type: 'strength',
    durationMinutes: 30,
    caloriesBurnedEst: 200,
    description: '3 set: Knee Push-up 10x, Wall Sit 35 detik, Bird-Dog 12x, Jumping Jack Low-Impact 20x.',
  },
  {
    id: 'wo-jumat',
    dayKey: 'jumat',
    dayLabel: 'Jumat',
    title: 'Kardio Jalan Cepat / Naik Turun Tangga',
    type: 'cardio',
    durationMinutes: 30,
    caloriesBurnedEst: 200,
    description: 'Jalan cepat sore 30 menit atau senam aerobik low-impact di kamar.',
  },
  {
    id: 'wo-sabtu',
    dayKey: 'sabtu',
    dayLabel: 'Sabtu',
    title: 'Olahraga Pilihan Menyenangkan',
    type: 'custom',
    durationMinutes: 35,
    caloriesBurnedEst: 220,
    description: 'Badminton santai, bersepeda, berenang, atau jalan santai keliling taman/mall.',
  },
  {
    id: 'wo-minggu',
    dayKey: 'minggu',
    dayLabel: 'Minggu',
    title: 'Istirahat Penuh & Persiapan Mingguan',
    type: 'rest',
    durationMinutes: 0,
    caloriesBurnedEst: 0,
    description: 'Recovery otot, tidur cukup 7–8 jam, dan cek daftar belanja mingguan di NutriPop.',
  },
];

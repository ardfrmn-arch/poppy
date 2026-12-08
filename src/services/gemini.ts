import { ScannedFoodResult, UserProfile } from '../types';
import { calculateNutritionMetrics } from '../utils/nutrition';

export interface AskDietAssistantParams {
  message: string;
  profile: UserProfile;
  consumedCaloriesToday: number;
  consumedProteinToday: number;
  history: Array<{ role: 'user' | 'model'; text: string }>;
}

export function buildPoppySystemInstruction(
  profile: UserProfile,
  consumedCaloriesToday: number,
  consumedProteinToday: number
): string {
  const metrics = calculateNutritionMetrics(profile);
  const remainingCalories = Math.max(0, metrics.targetCalories - consumedCaloriesToday);
  const remainingProtein = Math.max(0, metrics.macros.proteinG - consumedProteinToday);

  return [
    `Kamu adalah NutriPop AI, asisten gizi dan pendamping diet personal untuk ${profile.name} (wanita, ${profile.age} tahun, TB ${profile.heightCm} cm, BB saat ini ${profile.currentWeightKg} kg, target BB ${profile.targetWeightKg} kg).`,
    `Target kalori harian ${profile.name}: ${metrics.targetCalories} kkal/hari (TDEE ${metrics.tdee} kkal, defisit ${metrics.actualDeficit} kkal).`,
    `Target protein harian: ${metrics.macros.proteinG}g, karbohidrat: ${metrics.macros.carbsG}g, lemak: ${metrics.macros.fatG}g.`,
    `Status hari ini: sudah makan ${consumedCaloriesToday} kkal (protein ${consumedProteinToday}g). Sisa kuota kalori hari ini: ${remainingCalories} kkal (sisa target protein: ${remainingProtein}g).`,
    `Preferensi makanan: ${
      profile.prepPreference === 'warteg'
        ? 'sering beli di warteg/luar'
        : profile.prepPreference === 'cook'
        ? 'suka masak cepat <15 menit'
        : profile.prepPreference === 'no_cook'
        ? 'tanpa kompor/praktis'
        : 'campuran (warteg, masak cepat, dan tanpa kompor)'
    }.`,
    profile.allergies.length > 0
      ? `Alergi/pantangan wajib dihindari: ${profile.allergies.join(', ')}.`
      : 'Tidak ada alergi makanan khusus.',
    'Gunakan bahasa Indonesia yang hangat, suportif, praktis, tidak menghakimi (no streak guilt), sebutkan estimasi kalori & protein pada setiap saran makanan lokal Indonesia, dan buat jawaban ringkas mudah dibaca di layar HP.',
  ].join(' ');
}

export async function askDietAssistant(params: AskDietAssistantParams): Promise<string> {
  const systemInstruction = buildPoppySystemInstruction(
    params.profile,
    params.consumedCaloriesToday,
    params.consumedProteinToday
  );

  try {
    const response = await fetch('/api/gemini/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: params.message,
        systemInstruction,
        history: params.history,
      }),
    });

    const data = (await response.json()) as { text?: string; error?: string };
    if (!response.ok || data.error) {
      throw new Error(
        data.error ||
          'Layanan AI belum dapat terhubung. Pastikan GEMINI_API_KEY sudah diatur di Settings > Secrets.'
      );
    }

    return (
      data.text ||
      'Maaf, aku belum berhasil merangkum jawaban. Coba kirim ulang pertanyaanmu ya!'
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      msg.includes('Failed to fetch')
        ? 'Tidak dapat terhubung ke server AI. Periksa koneksi internetmu dan coba lagi ya.'
        : msg
    );
  }
}

export async function analyzeFoodPhoto(params: {
  base64Data: string;
  mimeType: string;
  note?: string;
}): Promise<ScannedFoodResult> {
  try {
    const response = await fetch('/api/gemini/scan-photo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    const data = (await response.json()) as Partial<ScannedFoodResult> & { error?: string };
    if (!response.ok || data.error) {
      throw new Error(
        data.error ||
          'Gagal menganalisis foto makanan. Pastikan GEMINI_API_KEY sudah aktif di Settings > Secrets.'
      );
    }

    return {
      name: String(data.name || 'Makanan Hasil Scan'),
      calories: Math.max(0, Math.round(Number(data.calories) || 0)),
      proteinG: Math.max(0, Math.round(Number(data.proteinG) || 0)),
      carbsG: Math.max(0, Math.round(Number(data.carbsG) || 0)),
      fatG: Math.max(0, Math.round(Number(data.fatG) || 0)),
      portionTip: String(
        data.portionTip ||
          'Tambahkan sayuran hijau segar dan kurangi kuah berminyak agar porsi makin seimbang.'
      ),
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      msg.includes('Failed to fetch')
        ? 'Tidak dapat terhubung ke server analisis foto. Periksa koneksi internetmu ya.'
        : msg
    );
  }
}

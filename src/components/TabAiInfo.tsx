import React, { useState } from 'react';
import {
  Send,
  Camera,
  Sparkles,
  BookOpen,
  ArrowRightLeft,
  Check,
  Loader2,
  AlertCircle,
  Utensils,
  HelpCircle,
  Upload,
} from 'lucide-react';
import {
  ChatMessage,
  DailyLog,
  LoggedMeal,
  MealSlot,
  ScannedFoodResult,
  UserProfile,
} from '../types';
import { FOOD_SWAPS, MYTH_FACTS, WARTEG_TIPS } from '../data/education';
import { SLOT_LABELS } from '../data/menus';
import { analyzeFoodPhoto, askDietAssistant } from '../services/gemini';
import { calculateNutritionMetrics, safeNumber } from '../utils/nutrition';

interface TabAiInfoProps {
  profile: UserProfile;
  todayLog: DailyLog;
  chatHistory: ChatMessage[];
  onAppendChatMessage: (msg: ChatMessage) => void;
  onLogMealToToday: (meal: Omit<LoggedMeal, 'id' | 'loggedAt'>) => void;
}

type AiSubTab = 'assistant' | 'scan' | 'guide';

const QUICK_QUESTIONS = [
  'Rekomendasi menu warteg di bawah 450 kkal',
  'Pengen ngemil manis tapi tetap aman',
  'Ide makan malam cepat tanpa kompor',
];

export const TabAiInfo: React.FC<TabAiInfoProps> = ({
  profile,
  todayLog,
  chatHistory,
  onAppendChatMessage,
  onLogMealToToday,
}) => {
  const [subTab, setSubTab] = useState<AiSubTab>('assistant');

  // Chat state
  const [inputMsg, setInputMsg] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Photo Scan state
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [photoMimeType, setPhotoMimeType] = useState<string>('image/jpeg');
  const [photoNote, setPhotoNote] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scannedResult, setScannedResult] = useState<ScannedFoodResult | null>(null);
  const [scanSlot, setScanSlot] = useState<MealSlot>('lunch');
  const [scanSavedSuccess, setScanSavedSuccess] = useState(false);

  // Guide state
  const [swapCategoryFilter, setSwapCategoryFilter] = useState<string>('Semua');

  const metrics = calculateNutritionMetrics(profile);
  const consumedCalories = todayLog.loggedMeals.reduce((acc, m) => acc + m.calories, 0);
  const consumedProtein = todayLog.loggedMeals.reduce((acc, m) => acc + m.proteinG, 0);
  const remainingCalories = Math.max(0, metrics.targetCalories - consumedCalories);

  const handleSendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isChatLoading) return;

    setChatError(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    onAppendChatMessage(userMsg);
    setInputMsg('');
    setIsChatLoading(true);

    try {
      const replyText = await askDietAssistant({
        message: trimmed,
        profile,
        consumedCaloriesToday: consumedCalories,
        consumedProteinToday: consumedProtein,
        history: chatHistory.map((m) => ({ role: m.role, text: m.text })),
      });

      onAppendChatMessage({
        id: `model-${Date.now()}`,
        role: 'model',
        text: replyText,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Terjadi kendala saat menghubungi asisten AI.';
      setChatError(errMsg);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError(null);
    setScanSavedSuccess(false);
    setPhotoMimeType(file.type || 'image/jpeg');

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Generates a clean canvas sample food image so Poppy can test photo scanning immediately
  const handleLoadSampleFoodPhoto = () => {
    setScanError(null);
    setScanSavedSuccess(false);
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#E8F3EE';
      ctx.fillRect(0, 0, 400, 300);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(200, 150, 115, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2E7D5B';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Piring Warteg Sehat Poppy', 200, 125);
      ctx.fillStyle = '#1A202C';
      ctx.font = '14px sans-serif';
      ctx.fillText('Nasi 1 Kepal + Dada Ayam Bakar', 200, 155);
      ctx.fillText('+ Tumis Kangkung + Tempe', 200, 180);
    }
    const dataUrl = canvas.toDataURL('image/png');
    setPreviewDataUrl(dataUrl);
    setPhotoMimeType('image/png');
    setPhotoNote('Nasi 1 kepal, dada ayam bakar, tumis kangkung, dan tempe 1 potong');
  };

  const handleAnalyzePhoto = async () => {
    if (!previewDataUrl || isScanning) return;
    setIsScanning(true);
    setScanError(null);
    setScanSavedSuccess(false);

    try {
      const result = await analyzeFoodPhoto({
        base64Data: previewDataUrl,
        mimeType: photoMimeType,
        note: photoNote,
      });
      setScannedResult(result);
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Gagal menganalisis foto makanan. Pastikan API key sudah aktif.';
      setScanError(errMsg);
    } finally {
      setIsScanning(false);
    }
  };

  const handleSaveScannedToLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedResult) return;
    onLogMealToToday({
      name: scannedResult.name.trim() || 'Makanan Hasil Scan AI',
      slot: scanSlot,
      calories: Math.max(0, Math.round(safeNumber(scannedResult.calories, 0))),
      proteinG: Math.max(0, Math.round(safeNumber(scannedResult.proteinG, 0))),
      carbsG: Math.max(0, Math.round(safeNumber(scannedResult.carbsG, 0))),
      fatG: Math.max(0, Math.round(safeNumber(scannedResult.fatG, 0))),
    });
    setScanSavedSuccess(true);
  };

  const filteredSwaps =
    swapCategoryFilter === 'Semua'
      ? FOOD_SWAPS
      : FOOD_SWAPS.filter((s) => s.category === swapCategoryFilter);

  return (
    <div className="space-y-4 pb-6">
      <div className="pt-1">
        <h1 className="text-xl font-bold text-[#1A202C] tracking-tight">
          Asisten Gizi AI & Panduan Diet
        </h1>
        <p className="text-xs text-[#64748B]">
          Tanya jawab kontekstual sesuai sisa kalorimu ({remainingCalories} kkal) & edukasi praktis
        </p>
      </div>

      {/* Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Sub-tab AI dan Info"
        className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-200/70"
      >
        {(
          [
            { id: 'assistant', label: 'Asisten AI' },
            { id: 'scan', label: 'Scan Foto' },
            { id: 'guide', label: 'Panduan Diet' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={subTab === tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[40px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-white text-[#2E7D5B] shadow-2xs'
                : 'text-[#64748B] hover:text-[#1A202C]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: ASISTEN AI */}
      {subTab === 'assistant' && (
        <div className="space-y-3.5">
          {/* Konteks Aktif */}
          <div className="rounded-2xl bg-[#E8F3EE] p-3.5 border border-[#2E7D5B]/15 flex items-center justify-between text-xs">
            <div>
              <span className="font-bold text-[#2E7D5B]">Konteks {profile.name}: </span>
              <span className="text-[#1A202C] tabular-nums">
                Sisa kuota {remainingCalories} kkal · Target protein {metrics.macros.proteinG}g
              </span>
            </div>
          </div>

          {/* 3 Tombol Pertanyaan Cepat */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#64748B]">
              Pertanyaan Cepat (1-Klik):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isChatLoading}
                  onClick={() => handleSendMessage(q)}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-[#1A202C] hover:border-[#2E7D5B] hover:text-[#2E7D5B] transition-colors text-left"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Riwayat Chat */}
          <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-3 max-h-[360px] overflow-y-auto">
            {chatHistory.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#2E7D5B] text-white'
                      : 'bg-[#F8FAF8] text-[#1A202C] border border-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {isChatLoading && (
              <div className="flex items-center gap-2 text-xs text-[#64748B] px-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#2E7D5B]" />
                <span>NutriPop AI sedang menyusun rekomendasi...</span>
              </div>
            )}

            {chatError && (
              <div className="rounded-xl bg-[#D97742]/10 border border-[#D97742]/30 p-3 flex items-start gap-2.5 text-xs text-[#1A202C]">
                <AlertCircle className="w-4 h-4 text-[#D97742] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#D97742]">Info Koneksi AI</p>
                  <p className="mt-0.5 text-[#64748B]">{chatError}</p>
                </div>
              </div>
            )}
          </div>

          {/* Input Chat */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputMsg);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              placeholder="Tanya menu darurat atau bahan di kulkas..."
              className="flex-1 min-h-[44px] rounded-2xl bg-white border border-slate-200 px-4 text-xs text-[#1A202C] focus:outline-none focus:border-[#2E7D5B]"
            />
            <button
              type="submit"
              disabled={isChatLoading || !inputMsg.trim()}
              aria-label="Kirim pesan ke AI"
              className="min-w-[44px] min-h-[44px] px-4 rounded-2xl bg-[#2E7D5B] text-white text-xs font-semibold hover:bg-[#25664A] disabled:opacity-40 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>Kirim</span>
            </button>
          </form>
        </div>
      )}

      {/* SUB-TAB 2: SCAN FOTO MAKANAN */}
      {subTab === 'scan' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-3.5">
            <div>
              <h2 className="text-sm font-bold text-[#1A202C]">
                Analisis Kalori dari Foto Makanan
              </h2>
              <p className="text-xs text-[#64748B]">
                Unggah atau potret piring makananmu, lalu biarkan Gemini mengestimasi kalori & makronya
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <label className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E8F3EE] text-[#2E7D5B] text-xs font-semibold hover:bg-[#d8ece2] flex items-center justify-center gap-2 cursor-pointer transition-colors">
                <Camera className="w-4 h-4" />
                <span>Pilih / Ambil Foto Makanan</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleLoadSampleFoodPhoto}
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#64748B] hover:text-[#1A202C] hover:bg-slate-50 transition-colors"
              >
                Gunakan Contoh Foto
              </button>
            </div>

            {previewDataUrl && (
              <div className="space-y-3">
                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-[#F8FAF8] max-h-52 flex items-center justify-center">
                  <img
                    src={previewDataUrl}
                    alt="Preview makanan yang akan dianalisis"
                    referrerPolicy="no-referrer"
                    className="max-h-52 w-auto object-contain"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                    Catatan tambahan (opsional, misal: &ldquo;nasi setengah porsi&rdquo;)
                  </label>
                  <input
                    type="text"
                    value={photoNote}
                    onChange={(e) => setPhotoNote(e.target.value)}
                    placeholder="Contoh: Ayam bakar dada + nasi 1 kepal"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1A202C] focus:outline-none focus:border-[#2E7D5B]"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAnalyzePhoto}
                  disabled={isScanning}
                  className="w-full min-h-[44px] rounded-xl bg-[#2E7D5B] text-white text-xs font-semibold hover:bg-[#25664A] disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                >
                  {isScanning ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menganalisis Kalori & Makro...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Analisis Kalori</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {scanError && (
              <div className="rounded-xl bg-[#D97742]/10 border border-[#D97742]/30 p-3 flex items-start gap-2.5 text-xs text-[#1A202C]">
                <AlertCircle className="w-4 h-4 text-[#D97742] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#D97742]">Gagal Menganalisis Foto</p>
                  <p className="mt-0.5 text-[#64748B]">{scanError}</p>
                </div>
              </div>
            )}
          </div>

          {/* Hasil Analisis (Form yang Bisa Diedit) */}
          {scannedResult && (
            <form
              onSubmit={handleSaveScannedToLog}
              className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1A202C]">
                  Hasil Estimasi AI (Bisa Diedit)
                </h3>
                <span className="text-xs font-semibold text-[#2E7D5B]">Siap Dicatat</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                  Nama Makanan
                </label>
                <input
                  type="text"
                  required
                  value={scannedResult.name}
                  onChange={(e) =>
                    setScannedResult({ ...scannedResult, name: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1A202C]"
                />
              </div>

              <div className="grid grid-cols-4 gap-2 tabular-nums">
                <div>
                  <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                    Kalori (kkal)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={scannedResult.calories}
                    onChange={(e) =>
                      setScannedResult({
                        ...scannedResult,
                        calories: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold text-[#1A202C]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={scannedResult.proteinG}
                    onChange={(e) =>
                      setScannedResult({
                        ...scannedResult,
                        proteinG: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold text-[#D97742]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                    Karbo (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={scannedResult.carbsG}
                    onChange={(e) =>
                      setScannedResult({
                        ...scannedResult,
                        carbsG: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold text-[#2E7D5B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                    Lemak (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={scannedResult.fatG}
                    onChange={(e) =>
                      setScannedResult({
                        ...scannedResult,
                        fatG: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold text-[#4A6FA5]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A202C] mb-1">
                  Simpan ke Slot Waktu Makan
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['breakfast', 'lunch', 'dinner', 'snack'] as MealSlot[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setScanSlot(s)}
                      className={`py-2 px-2 rounded-xl text-xs font-semibold border ${
                        scanSlot === s
                          ? 'bg-[#E8F3EE] border-[#2E7D5B] text-[#2E7D5B]'
                          : 'border-slate-200 text-[#64748B]'
                      }`}
                    >
                      {SLOT_LABELS[s]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-[#E8F3EE] p-3 text-xs text-[#1A202C]">
                <span className="font-bold text-[#2E7D5B]">Saran Porsi AI: </span>
                {scannedResult.portionTip}
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#2E7D5B] text-white text-xs font-semibold hover:bg-[#25664A] flex items-center justify-center gap-1.5 transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>
                  {scanSavedSuccess
                    ? 'Tersimpan di Log Hari Ini!'
                    : 'Simpan ke Log Hari Ini'}
                </span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* SUB-TAB 3: PANDUAN DIET RINGKAS */}
      {subTab === 'guide' && (
        <div className="space-y-4">
          {/* Visual Diagram Isi Piringku */}
          <section className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-3">
            <div>
              <h2 className="text-sm font-bold text-[#1A202C]">
                Panduan Visual &ldquo;Isi Piringku&rdquo;
              </h2>
              <p className="text-xs text-[#64748B]">
                Rumus proporsi piring setiap makan siang & malam tanpa perlu timbangan rumit
              </p>
            </div>

            <div className="flex items-center gap-4">
              {/* Visual Plate Circle */}
              <div className="w-32 h-32 rounded-full border-4 border-slate-200 overflow-hidden shrink-0 grid grid-cols-2 shadow-inner">
                <div className="bg-[#E8F3EE] flex flex-col items-center justify-center p-2 text-center border-r border-slate-200">
                  <span className="text-xs font-bold text-[#2E7D5B]">1/2 Piring</span>
                  <span className="text-[10px] text-[#1A202C] font-medium">
                    Sayur & Buah
                  </span>
                </div>
                <div className="grid grid-rows-2">
                  <div className="bg-[#D97742]/15 flex flex-col items-center justify-center p-1 text-center border-b border-slate-200">
                    <span className="text-[11px] font-bold text-[#D97742]">1/4</span>
                    <span className="text-[10px] text-[#1A202C] font-medium">
                      Protein
                    </span>
                  </div>
                  <div className="bg-[#4A6FA5]/15 flex flex-col items-center justify-center p-1 text-center">
                    <span className="text-[11px] font-bold text-[#4A6FA5]">1/4</span>
                    <span className="text-[10px] text-[#1A202C] font-medium">
                      Karbohidrat
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <p className="font-bold text-[#2E7D5B]">50% Sayuran Hijau & Serat</p>
                  <p className="text-[#64748B]">
                    Bayam, kangkung, capcay, brokoli, lalapan segar.
                  </p>
                </div>
                <div>
                  <p className="font-bold text-[#D97742]">25% Protein Hewani + Nabati</p>
                  <p className="text-[#64748B]">
                    Dada ayam, ikan bakar/pepes, telur rebus, tahu & tempe.
                  </p>
                </div>
                <div>
                  <p className="font-bold text-[#4A6FA5]">25% Karbohidrat (1 Kepal)</p>
                  <p className="text-[#64748B]">
                    Nasi putih/merah 1 kepalan tangan, kentang, atau oat.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Kartu Interaktif Food Swap */}
          <section className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#1A202C]">
                  Kartu Pintar &ldquo;Food Swap&rdquo;
                </h2>
                <p className="text-xs text-[#64748B]">
                  Tukar pilihan tinggi kalori dengan alternatif nikmat yang jauh lebih hemat kalori
                </p>
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {['Semua', 'Minuman', 'Camilan', 'Olahan Protein', 'Saus & Karbo'].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSwapCategoryFilter(cat)}
                    className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      swapCategoryFilter === cat
                        ? 'bg-[#2E7D5B] text-white'
                        : 'bg-[#F8FAF8] text-[#64748B]'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            <div className="space-y-2.5">
              {filteredSwaps.map((swap) => (
                <div
                  key={swap.id}
                  className="rounded-xl border border-slate-100 bg-[#F8FAF8] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#64748B]">{swap.category}</span>
                    <span className="font-bold text-[#2E7D5B] tabular-nums">
                      Hemat -{swap.savedKcal} kkal
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-lg bg-white p-2.5 border border-slate-200/70">
                      <p className="text-[11px] font-semibold text-[#D97742] tabular-nums">
                        Tinggi Kalori · {swap.highCalKcal} kkal
                      </p>
                      <p className="font-bold text-[#1A202C] mt-0.5">{swap.highCalName}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">{swap.highCalNote}</p>
                    </div>

                    <div className="rounded-lg bg-[#E8F3EE] p-2.5 border border-[#2E7D5B]/20">
                      <p className="text-[11px] font-semibold text-[#2E7D5B] tabular-nums">
                        Lebih Ramah · {swap.betterKcal} kkal
                      </p>
                      <p className="font-bold text-[#1A202C] mt-0.5">{swap.betterName}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">{swap.betterNote}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Tips Makan di Warteg */}
          <section className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-2.5">
            <h2 className="text-sm font-bold text-[#1A202C]">
              5 Strategi Makan Enak & Tetap Kurus di Warteg
            </h2>
            <div className="space-y-2">
              {WARTEG_TIPS.map((tip, idx) => (
                <div key={idx} className="rounded-xl bg-[#F8FAF8] p-3 space-y-1">
                  <p className="text-xs font-bold text-[#2E7D5B]">{tip.title}</p>
                  <p className="text-xs text-[#64748B] leading-relaxed">{tip.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Mitos vs Fakta Diet */}
          <section className="rounded-2xl bg-white p-4 shadow-xs border border-slate-100 space-y-2.5">
            <h2 className="text-sm font-bold text-[#1A202C]">Mitos vs. Fakta Diet</h2>
            <div className="space-y-2.5">
              {MYTH_FACTS.map((mf) => (
                <div key={mf.id} className="rounded-xl bg-[#F8FAF8] p-3 space-y-1.5 text-xs">
                  <p className="font-bold text-[#D97742]">Mitos: &ldquo;{mf.myth}&rdquo;</p>
                  <p className="text-[#1A202C]">
                    <span className="font-bold text-[#2E7D5B]">Fakta: </span>
                    {mf.fact}
                  </p>
                  <p className="text-[11px] text-[#64748B] pt-0.5">
                    Tips Praktis: {mf.practicalTip}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

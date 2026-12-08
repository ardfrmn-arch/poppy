import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: unknown;
    config?: Record<string, unknown>;
  }
) {
  const modelsToTry = ['gemini-2.5-flash', 'gemini-4-hydrogen'];
  let lastError: unknown = null;
  for (const model of modelsToTry) {
    try {
      return await ai.models.generateContent({
        model,
        contents: params.contents as never,
        config: params.config as never,
      });
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('404') || msg.includes('NOT_FOUND') || msg.includes('not found')) {
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '12mb' }));

  // AI Diet Assistant Chat Endpoint
  app.post('/api/gemini/chat', async (req, res) => {
    try {
      const ai = getGenAIClient();
      if (!ai) {
        res.status(503).json({
          error: 'API Key Gemini belum aktif. Silakan atur GEMINI_API_KEY di panel Settings > Secrets Google AI Studio.',
        });
        return;
      }

      const { message, systemInstruction, history } = req.body as {
        message: string;
        systemInstruction?: string;
        history?: Array<{ role: 'user' | 'model'; text: string }>;
      };

      if (!message || typeof message !== 'string') {
        res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
        return;
      }

      const contents = [
        ...(Array.isArray(history)
          ? history.slice(-8).map((item) => ({
              role: item.role,
              parts: [{ text: item.text }],
            }))
          : []),
        {
          role: 'user',
          parts: [{ text: message }],
        },
      ];

      const response = await generateWithFallback(ai, {
        contents,
        config: {
          systemInstruction:
            systemInstruction ||
            'Kamu adalah NutriPop AI, asisten gizi personal yang hangat, suportif, praktis, dan ahli makanan lokal Indonesia untuk Poppy.',
        },
      });

      res.json({
        text: response.text || 'Maaf, saya belum bisa memberikan jawaban saat ini. Coba ulangi pertanyaanmu ya!',
      });
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      let friendly = 'Terjadi kendala saat menghubungi asisten AI. Pastikan koneksi internet stabil dan API key sudah aktif.';
      if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('403') || rawMessage.includes('400')) {
        friendly = 'API Key Gemini tidak valid atau belum diatur. Silakan periksa API Key di panel Settings > Secrets.';
      } else if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
        friendly = 'Kuota pemakaian AI sedang penuh (429). Tunggu sebentar atau gunakan API key dengan kuota lebih tinggi di Settings > Secrets.';
      }
      res.status(500).json({ error: friendly, details: rawMessage });
    }
  });

  // Multimodal Food Photo Scan Endpoint
  app.post('/api/gemini/scan-photo', async (req, res) => {
    try {
      const ai = getGenAIClient();
      if (!ai) {
        res.status(503).json({
          error: 'API Key Gemini belum aktif. Silakan atur GEMINI_API_KEY di panel Settings > Secrets Google AI Studio.',
        });
        return;
      }

      const { base64Data, mimeType, note } = req.body as {
        base64Data: string;
        mimeType: string;
        note?: string;
      };

      if (!base64Data || !mimeType) {
        res.status(400).json({ error: 'Data foto makanan tidak lengkap.' });
        return;
      }

      const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;

      const promptText = `Analisis foto makanan ini untuk aplikasi diet NutriPop di Indonesia. ${
        note ? `Catatan tambahan dari pengguna: "${note}". ` : ''
      }Berikan estimasi realistis nama makanan dalam bahasa Indonesia, total kalori (kkal), protein (gram), karbohidrat (gram), lemak (gram), dan 1 tips singkat yang ramah serta suportif untuk menyeimbangkan porsinya.`;

      const response = await generateWithFallback(ai, {
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            {
              text: promptText,
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: {
                type: Type.STRING,
                description: 'Nama hidangan makanan dalam bahasa Indonesia',
              },
              calories: {
                type: Type.NUMBER,
                description: 'Estimasi total kalori (kkal)',
              },
              proteinG: {
                type: Type.NUMBER,
                description: 'Estimasi protein dalam gram',
              },
              carbsG: {
                type: Type.NUMBER,
                description: 'Estimasi karbohidrat dalam gram',
              },
              fatG: {
                type: Type.NUMBER,
                description: 'Estimasi lemak dalam gram',
              },
              portionTip: {
                type: Type.STRING,
                description: 'Satu saran praktis dan suportif dalam bahasa Indonesia untuk menyeimbangkan porsi makanan ini',
              },
            },
            required: ['name', 'calories', 'proteinG', 'carbsG', 'fatG', 'portionTip'],
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson);

      res.json({
        name: String(parsed.name || 'Makanan Hasil Scan'),
        calories: Math.max(0, Math.round(Number(parsed.calories) || 0)),
        proteinG: Math.max(0, Math.round(Number(parsed.proteinG) || 0)),
        carbsG: Math.max(0, Math.round(Number(parsed.carbsG) || 0)),
        fatG: Math.max(0, Math.round(Number(parsed.fatG) || 0)),
        portionTip: String(
          parsed.portionTip || 'Tambahkan porsi sayuran hijau dan kurangi minyak berlebih agar lebih seimbang.'
        ),
      });
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      let friendly = 'Gagal menganalisis foto makanan. Pastikan foto cukup jelas dan API key sudah aktif.';
      if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('403')) {
        friendly = 'API Key Gemini tidak valid atau belum diatur. Silakan periksa API Key di panel Settings > Secrets.';
      } else if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
        friendly = 'Kuota pemakaian AI sedang penuh (429). Coba lagi beberapa saat lagi ya!';
      }
      res.status(500).json({ error: friendly, details: rawMessage });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NutriPop server running on http://localhost:${PORT}`);
  });
}

startServer();

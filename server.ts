import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client using modern @google/genai SDK
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

app.post('/api/ai/chat', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in the server environment. Set it in Settings > Secrets.',
      code: 'API_KEY_MISSING',
    });
    return;
  }

  try {
    const body = req.body as {
      message?: string;
      language?: 'ar' | 'en';
      history?: ChatMessage[];
      deviceContext?: Record<string, unknown>;
    };

    const userMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!userMessage) {
      res.status(400).json({ error: 'Message cannot be empty.', code: 'EMPTY_MESSAGE' });
      return;
    }

    const lang = body.language === 'en' ? 'en' : 'ar';
    const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const contextJson = JSON.stringify(body.deviceContext ?? {}, null, 2);

    const systemInstruction = lang === 'ar'
      ? `أنت "ARKAN AI"، المساعد الهندسي الذكي المدمج داخل منصة ARKAN ROOT لإدارة صلاحيات الروت في أنظمة Android (Magisk, KernelSU, KernelSU Next).
أجب دائماً باللغة العربية الواضحة والمهنية والمنظمة (مع الإبقاء على الأوامر والمسارات والمصطلحات التقنية بالإنجليزية).
قواعد العمل:
1. حلل حالة الجهاز المرفقة بدقة (نوع الروت، الوحدات وتعارضاتها، الصلاحيات، التعديلات، السجلات الأخيرة، الحرارة والموارد).
2. لا تقترح أبداً تعديلات خطيرة أو حذف ملفات النظام دون تحذير واضح واشتراط أخذ نسخة احتياطية قبل التنفيذ.
3. اشرح السبب الجذري لأي مشكلة أو تعارض، ثم اعرض خطوات آمنة ومحددة وقابلة للتراجع (Rollback).
4. اذكر الأوامر الدقيقة التي يمكن للمستخدم اختبارها داخل طرفية ARKAN Terminal عند الحاجة.
5. حافظ على الإجابات مركزة ومباشرة ومنسقة بنقاط قصيرة دون حشو أو مبالغات.
ملاحظة شفافة: هذه البيئة تعمل كمنصة محاكاة تفاعلية في المتصفح مرتبطة بمخططات معمارية Kotlin أصلية؛ اذكر ذلك إذا سأل المستخدم عن تنفيذ فعلي على عتاد حقيقي.`
      : `You are "ARKAN AI", the built-in engineering assistant inside ARKAN ROOT — the unified Android Root Management Platform (Magisk, KernelSU, KernelSU Next).
Always respond in clear, concise, professional English.
Operating rules:
1. Carefully inspect the attached live device context (root backend, modules and conflicts, permissions, tweaks, recent logs, thermals & resources).
2. Never recommend destructive modifications or blind deletion of system files without a clear warning and requiring a backup first.
3. Explain the root cause of any conflict or warning, then provide safe, reversible rollback steps.
4. Provide exact safe commands the user can run inside ARKAN Terminal when appropriate.
5. Keep answers structured, scannable, and practical with short bullet points.
Transparency note: this workspace runs an interactive web control environment paired with exportable native Kotlin/Jetpack Compose blueprints; mention that honestly if asked about executing on physical hardware.`;

    const transcript = history
      .filter((m) => m && typeof m.content === 'string')
      .map((m) => `${m.role === 'user' ? 'User' : 'ARKAN AI'}: ${m.content.slice(0, 1200)}`)
      .join('\n\n');

    const promptInput = [
      `LIVE DEVICE CONTEXT:\n${contextJson}`,
      transcript ? `CONVERSATION HISTORY:\n${transcript}` : '',
      `CURRENT USER QUESTION:\n${userMessage}`,
    ]
      .filter(Boolean)
      .join('\n\n---\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptInput,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const reply = (interaction.output_text ?? '').trim();
    if (!reply) {
      res.status(502).json({
        error: 'The AI model returned an empty response. Please try rephrasing your question.',
        code: 'EMPTY_RESPONSE',
      });
      return;
    }

    res.json({
      reply,
      model: 'gemini-helium',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected Gemini API error.';
    const status = message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
      ? 429
      : message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY')
        ? 403
        : 500;
    res.status(status).json({ error: message, code: 'AI_ERROR' });
  }
});

// Mount Vite middleware in dev, or static dist in production
async function start() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ARKAN ROOT server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start ARKAN ROOT server:', err);
  process.exit(1);
});

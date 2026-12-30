import { Bot, Loader2, Send, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChatMessage, Language } from '../../types/arkan';
import { t } from '../../utils/i18n';

interface AiAssistantViewProps {
  language: Language;
  messages: ChatMessage[];
  setMessages: (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void;
  buildDeviceContext: () => Record<string, unknown>;
}

const PROMPTS_AR = [
  'حلل تعارضات الوحدات الحالية واشرح الحل الآمن خطوة بخطوة',
  'راجع آخر التحذيرات والأخطاء في سجل التدقيق',
  'هل إعدادات النواة والحرارة الحالية متوازنة؟',
  'اقترح أوامر طرفية آمنة لفحص سلامة الروت وSELinux',
];

const PROMPTS_EN = [
  'Analyze my current module conflicts and give safe rollback steps',
  'Review recent warnings and errors from the audit logs',
  'Are my current kernel tweaks and thermals balanced?',
  'Suggest safe terminal commands to verify root and SELinux health',
];

export function AiAssistantView({
  language,
  messages,
  setMessages,
  buildDeviceContext,
}: AiAssistantViewProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language,
          history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          deviceContext: buildDeviceContext(),
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };

      if (!res.ok || !data.reply) {
        throw new Error(
          data.error ||
            t(
              language,
              'تعذر الاتصال بخدمة الذكاء الاصطناعي. يرجى المحاولة مجدداً.',
              'Failed to reach AI diagnostics service. Please try again.'
            )
        );
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: unknown) {
      const errText =
        err instanceof Error
          ? err.message
          : t(language, 'حدث خطأ غير متوقع.', 'Unexpected error occurred.');
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: errText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const prompts = language === 'ar' ? PROMPTS_AR : PROMPTS_EN;
  const ctx = buildDeviceContext() as {
    detectedConflicts?: unknown[];
    enabledModules?: unknown[];
    recentWarningsAndErrors?: unknown[];
  };

  return (
    <div className="space-y-5 animate-view-in flex flex-col min-h-[calc(100vh-120px)]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            {t(language, 'مساعد ARKAN الذكي', 'ARKAN AI Assistant')}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {t(
              language,
              'يقرأ حالة الجهاز والوحدات والتعارضات والسجلات الحية ليقدّم تشخيصاً وخطوات إصلاح آمنة.',
              'Reads live device state, module conflicts, tweaks, and audit logs for safe, reversible guidance.'
            )}
          </p>
        </div>

        {messages.length > 0 && (
          <button
            onClick={() => setMessages([])}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-400 hover:text-red-400 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t(language, 'مسح المحادثة', 'Clear Chat')}</span>
          </button>
        )}
      </div>

      {/* Live Context Summary */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 border-b border-white/[0.06] pb-3">
        <span>{t(language, 'السياق المرفق تلقائياً:', 'Attached context:')}</span>
        <span className="font-mono-tabular text-zinc-200">
          {ctx.enabledModules?.length ?? 0} {t(language, 'وحدة نشطة', 'modules')}
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono-tabular text-amber-400">
          {ctx.detectedConflicts?.length ?? 0} {t(language, 'تعارض', 'conflicts')}
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono-tabular text-zinc-200">
          {ctx.recentWarningsAndErrors?.length ?? 0} {t(language, 'تحذير/خطأ', 'warnings/errors')}
        </span>
      </div>

      {/* Chat Viewport */}
      <div className="glass-panel rounded-2xl flex-1 flex flex-col overflow-hidden min-h-[380px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-8 gap-5">
              <div className="h-12 w-12 rounded-2xl border border-white/[0.08] bg-[var(--accent-soft)] flex items-center justify-center">
                <Bot className="h-6 w-6 text-[var(--accent-hover)]" />
              </div>
              <div className="max-w-md space-y-1.5">
                <h3 className="font-display text-base font-bold text-white">
                  {t(language, 'كيف أساعدك في فحص النظام اليوم؟', 'How can I help diagnose your system today?')}
                </h3>
                <p className="text-xs text-zinc-400">
                  {t(
                    language,
                    'اختر أحد الأسئلة السريعة أدناه أو اكتب استفسارك مباشرة ليتم تحليله مع حالة الجهاز الحالية.',
                    'Choose a quick diagnostic prompt below or ask anything about your live configuration.'
                  )}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-2xl">
                {prompts.map((p) => (
                  <button
                    key={p}
                    onClick={() => sendMessage(p)}
                    className="text-start rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 py-3 text-xs text-zinc-300 hover:bg-white/[0.06] hover:text-white transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : msg.error
                        ? 'border border-red-500/35 bg-red-500/10 text-red-200'
                        : 'border border-white/[0.08] bg-white/[0.03] text-zinc-200'
                  }`}
                >
                  <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                  <div
                    className={`mt-1.5 font-mono-tabular text-[10px] ${
                      msg.role === 'user' ? 'text-white/70' : 'text-zinc-500'
                    }`}
                  >
                    {msg.timestamp}
                  </div>
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-zinc-400 px-1">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-hover)]" />
              <span>{t(language, 'جارٍ تحليل حالة الجهاز...', 'Analyzing live device state...')}</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="border-t border-white/[0.07] p-3.5 flex items-center gap-2.5 bg-black/40"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            placeholder={t(
              language,
              'اسأل المساعد الذكي عن أي تعارض أو تعديل أو سجل...',
              'Ask ARKAN AI about conflicts, logs, tweaks, or recovery...'
            )}
            className="flex-1 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-[var(--accent-border)] focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{t(language, 'إرسال', 'Send')}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

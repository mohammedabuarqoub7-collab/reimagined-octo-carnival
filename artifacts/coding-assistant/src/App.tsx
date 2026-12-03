import { type ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  getGetChatStatusQueryKey,
  useGetChatStatus,
  useSendChatMessage,
} from '@workspace/api-client-react';
import {
  ArrowUp,
  Check,
  Code2,
  Copy,
  LoaderCircle,
  MessageSquareText,
  RotateCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import {
  Route,
  Switch,
  useLocation,
  Router as WouterRouter,
} from 'wouter';

const queryClient = new QueryClient();

type ChatMessage = { role: 'user' | 'assistant'; content: string };

const suggestions = [
  'اشرح لي الفرق بين let و const في JavaScript',
  'اكتب دالة Python للتحقق من أن الكلمة معكوسة',
  'كيف أتعامل مع الأخطاء في طلبات fetch؟',
];

function AssistantContent({ content, messageId }: { content: string; messageId: number }) {
  const [copiedBlock, setCopiedBlock] = useState<number | null>(null);
  const parts: Array<{ type: 'text' | 'code'; value: string; language?: string }> = [];
  const fence = /```([\w+-]*)[ \t]*\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fence.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', value: content.slice(lastIndex, match.index) });
    }
    parts.push({ type: 'code', value: match[2].replace(/\n$/, ''), language: match[1] });
    lastIndex = fence.lastIndex;
  }
  if (lastIndex < content.length || parts.length === 0) {
    parts.push({ type: 'text', value: content.slice(lastIndex) });
  }

  const copyCode = async (value: string, index: number) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedBlock(index);
      window.setTimeout(() => setCopiedBlock(null), 1600);
    } catch {
      setCopiedBlock(null);
    }
  };

  return (
    <div className="assistant-copy text-[15px] leading-8 text-slate-700">
      {parts.map((part, index) =>
        part.type === 'text' ? (
          <p
            key={`text-${messageId}-${index}`}
            className="whitespace-pre-wrap break-words"
            dir="auto"
            data-testid={`text-answer-${messageId}-${index}`}
          >
            {part.value}
          </p>
        ) : (
          <section
            key={`code-${messageId}-${index}`}
            className="my-4 overflow-hidden rounded-2xl border border-[#334149] bg-[#202c31] text-[#f1ede2] shadow-[0_10px_28px_rgba(31,43,48,0.12)]"
            dir="ltr"
            data-testid={`code-block-${messageId}-${index}`}
          >
            <header className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
              <span className="font-mono text-[11px] tracking-wide text-[#afc0bb]">
                {part.language || 'code'}
              </span>
              <button
                type="button"
                onClick={() => void copyCode(part.value, index)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs text-[#e1e8df] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ed987d]"
                aria-label={copiedBlock === index ? 'تم نسخ الشيفرة' : 'نسخ الشيفرة'}
                data-testid={`button-copy-code-${messageId}-${index}`}
              >
                {copiedBlock === index ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedBlock === index ? 'نُسخت' : 'نسخ'}</span>
              </button>
            </header>
            <pre className="overflow-x-auto px-5 py-4 text-left font-mono text-[13px] leading-6">
              <code>{part.value}</code>
            </pre>
          </section>
        ),
      )}
    </div>
  );
}

function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const scrollAnchor = useRef<HTMLDivElement>(null);
  const statusQuery = useGetChatStatus({
    query: { queryKey: getGetChatStatusQueryKey() },
  });
  const sendMessage = useSendChatMessage();
  const status = statusQuery.data;
  const canSend = Boolean(status?.ready) && !sendMessage.isPending;

  useEffect(() => {
    scrollAnchor.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sendMessage.isPending]);

  const submitMessage = (message = draft) => {
    const trimmed = message.trim();
    if (!trimmed || !canSend || trimmed.length > 12000) return;
    sendMessage.mutate(
      { data: { message: trimmed, history: messages.slice(-16) } },
      {
        onSuccess: (output) => {
          setMessages((current) => [
            ...current,
            { role: 'user', content: trimmed },
            { role: 'assistant', content: output.reply },
          ]);
          setDraft('');
        },
      },
    );
  };

  const clearContext = () => {
    setMessages([]);
    setDraft('');
    sendMessage.reset();
  };

  return (
    <main className="app-shell relative flex min-h-[100dvh] flex-col overflow-hidden" dir="rtl">
      <div className="topographic-grid pointer-events-none absolute inset-x-0 top-0 h-64 opacity-60" />
      <header className="relative z-10 flex h-[76px] shrink-0 items-center justify-between border-b border-[#e6dfd2] px-5 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-[14px] bg-[#26373b] text-[#f4eee2] shadow-sm">
            <Code2 size={20} strokeWidth={2.2} />
          </div>
          <div>
            <div className="text-[17px] font-bold leading-tight tracking-[-0.03em] text-[#263238]">سِراج</div>
            <div className="mt-0.5 text-[11px] font-medium tracking-[0.04em] text-[#78827e]">رفيقك في البرمجة</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div
            className="flex min-h-9 items-center gap-2 rounded-full border border-[#e5dfd4] bg-[#fbf9f3]/80 px-3 text-xs text-[#596663]"
            role="status"
            aria-live="polite"
            data-testid="status-service"
          >
            {statusQuery.isLoading ? (
              <>
                <span className="size-2 animate-pulse rounded-full bg-[#c9bba7]" />
                <span>نتحقق من الخدمة</span>
              </>
            ) : statusQuery.isError ? (
              <>
                <span className="size-2 rounded-full bg-[#bd5948]" />
                <span>تعذّر الاتصال</span>
              </>
            ) : status?.ready ? (
              <>
                <span className="size-2 rounded-full bg-[#4b987b]" />
                <span>الخدمة جاهزة</span>
              </>
            ) : (
              <>
                <span className="size-2 rounded-full bg-[#bd8050]" />
                <span>الخدمة غير متاحة</span>
              </>
            )}
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearContext}
              disabled={sendMessage.isPending}
              className="inline-flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-medium text-[#6a716c] transition-colors hover:bg-[#eee9df] hover:text-[#a44634] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9583d] disabled:cursor-not-allowed disabled:opacity-50"
              data-testid="button-clear-context"
            >
              <Trash2 size={15} />
              <span className="hidden sm:inline">مسح السياق</span>
            </button>
          )}
        </div>
      </header>

      <div className="relative z-[1] mx-auto flex w-full max-w-[860px] flex-1 flex-col px-4 sm:px-8">
        {messages.length === 0 ? (
          <section className="flex flex-1 flex-col justify-center pb-10 pt-12 sm:pb-16 sm:pt-16" data-testid="empty-chat">
            <div className="mb-8 flex items-center gap-3 text-[#b75a42]">
              <span className="h-px w-9 bg-[#d9a28e]" />
              <span className="text-xs font-semibold tracking-[0.12em]">مساحة آمنة للتعلّم</span>
            </div>
            <h1 className="max-w-[680px] text-[40px] font-semibold leading-[1.28] tracking-[-0.055em] text-[#263238] sm:text-[56px]">
              اكتب سؤالك.
              <br />
              <span className="text-[#b85039]">وافهم الشيفرة.</span>
            </h1>
            <p className="mt-5 max-w-[560px] text-[15px] leading-8 text-[#737b75] sm:text-base">
              شرح واضح بالعربية، وأمثلة تستطيع نسخها وتجربتها بنفسك. ابدأ من أي فكرة برمجية تشغلك.
            </p>
            <div className="mt-10 grid gap-2.5 sm:grid-cols-3">
              {suggestions.map((suggestion, index) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setDraft(suggestion)}
                  className="group flex min-h-[76px] items-start justify-between gap-3 rounded-2xl border border-[#e5dfd4] bg-[#fbf9f3]/75 px-4 py-3.5 text-right text-[13px] leading-6 text-[#59645f] transition-all hover:-translate-y-0.5 hover:border-[#d2b8aa] hover:bg-[#fffdf8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9583d]"
                  data-testid={`button-suggestion-${index}`}
                >
                  <span>{suggestion}</span>
                  <ArrowUp size={15} className="mt-1 shrink-0 rotate-[-45deg] text-[#b75a42] opacity-60 transition-opacity group-hover:opacity-100" />
                </button>
              ))}
            </div>
            <div className="mt-10 flex items-start gap-3 rounded-2xl border border-[#dce5dc] bg-[#eef3eb]/75 px-4 py-3.5 text-[12px] leading-6 text-[#5f7167]">
              <ShieldCheck size={17} className="mt-1 shrink-0 text-[#467b67]" />
              <p>سِراج يساعدك على الفهم والبناء. لا يقدّم إرشادات لتجاوز صلاحيات الوصول أو وسائل الحماية.</p>
            </div>
          </section>
        ) : (
          <section className="flex-1 py-8 sm:py-12" aria-label="المحادثة" data-testid="conversation">
            <div className="mb-8 flex items-center justify-between border-b border-[#e8e1d6] pb-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#35433f]">
                <MessageSquareText size={16} className="text-[#b75a42]" />
                <span>جلسة التعلّم</span>
              </div>
               <span className="font-mono text-[11px] text-[#8a8d84]">{messages.length / 2} {messages.length / 2 === 1 ? 'جولة' : 'جولات'}</span>
            </div>
            <div className="space-y-8">
              {messages.map((message, index) =>
                message.role === 'user' ? (
                  <article key={`user-${index}`} className="message-enter flex justify-start" data-testid={`message-user-${index}`}>
                    <div className="max-w-[88%] rounded-[20px_5px_20px_20px] bg-[#eee8dc] px-5 py-3.5 text-[15px] leading-7 text-[#34413d]" dir="auto">
                      {message.content}
                    </div>
                  </article>
                ) : (
                  <article key={`assistant-${index}`} className="message-enter flex gap-3.5" data-testid={`message-assistant-${index}`}>
                    <div className="mt-1 grid size-8 shrink-0 place-items-center rounded-xl bg-[#26373b] text-[#eee8dc]">
                      <Code2 size={15} />
                    </div>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="mb-1 text-xs font-semibold text-[#b1523b]">سِراج</div>
                      <AssistantContent content={message.content} messageId={index} />
                    </div>
                  </article>
                ),
              )}
              {sendMessage.isPending && (
                <div className="message-enter flex items-start gap-3.5" role="status" aria-live="polite" data-testid="status-assistant-loading">
                  <div className="mt-1 grid size-8 shrink-0 place-items-center rounded-xl bg-[#26373b] text-[#eee8dc]"><Code2 size={15} /></div>
                  <div className="pt-1.5">
                    <div className="mb-2 text-xs font-semibold text-[#b1523b]">سِراج يجهّز إجابة واضحة</div>
                    <div className="flex h-6 items-center gap-1.5" aria-label="جارٍ إعداد الرد">
                      <span className="typing-dot size-1.5 rounded-full bg-[#b75a42]" />
                      <span className="typing-dot size-1.5 rounded-full bg-[#b75a42]" />
                      <span className="typing-dot size-1.5 rounded-full bg-[#b75a42]" />
                    </div>
                  </div>
                </div>
              )}
              {sendMessage.isError && (
                <div className="flex items-start justify-between gap-4 rounded-2xl border border-[#e7c9bf] bg-[#fff5ef] px-4 py-3.5 text-sm text-[#8d4434]" role="alert" data-testid="error-send-message">
                  <p className="leading-6">لم نتمكن من إرسال السؤال. تحقّق من اتصالك وحاول مرة أخرى.</p>
                  <button
                    type="button"
                    onClick={() => submitMessage(draft)}
                    disabled={!draft.trim() || !status?.ready}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 font-semibold hover:bg-[#f4e4dc] disabled:opacity-45"
                    data-testid="button-retry-send"
                  >
                    <RotateCw size={14} />
                    إعادة المحاولة
                  </button>
                </div>
              )}
            </div>
            <div ref={scrollAnchor} />
          </section>
        )}

        <section className="sticky bottom-0 z-10 -mx-4 mt-auto bg-gradient-to-t from-[#f7f4ec] via-[#f7f4ec]/95 to-transparent px-4 pb-5 pt-8 sm:-mx-8 sm:px-8 sm:pb-7" aria-label="إرسال سؤال">
          {(statusQuery.isError || (status && !status.ready)) && (
            <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-[#ead4c7] bg-[#fff7f0] px-4 py-3 text-xs leading-5 text-[#8d5542]" role="alert" data-testid="error-service-status">
              <span>{statusQuery.isError ? 'تعذّر التحقق من حالة الخدمة. أعد المحاولة قبل إرسال سؤالك.' : 'الخدمة غير جاهزة حالياً، يرجى المحاولة لاحقاً.'}</span>
              <button
                type="button"
                onClick={() => void statusQuery.refetch()}
                className="inline-flex shrink-0 items-center gap-1.5 font-semibold hover:underline"
                data-testid="button-retry-status"
              >
                <RotateCw size={13} />
                إعادة المحاولة
              </button>
            </div>
          )}
          {statusQuery.isLoading && (
            <div className="mb-3 h-10 animate-pulse rounded-xl border border-[#e5dfd4] bg-[#fbf9f3]" aria-label="جارٍ التحقق من الخدمة" data-testid="skeleton-service-status" />
          )}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submitMessage();
            }}
            className="rounded-[22px] border border-[#ded6c8] bg-[#fffdf8] p-2 shadow-[0_12px_40px_rgba(64,54,40,0.09)] transition-shadow focus-within:border-[#c9907e] focus-within:shadow-[0_12px_40px_rgba(64,54,40,0.12)]"
            data-testid="form-chat"
          >
            <label htmlFor="chat-message" className="sr-only">اكتب سؤالك البرمجي</label>
            <textarea
              id="chat-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  submitMessage();
                }
              }}
              placeholder="ما الذي تريد فهمه اليوم؟"
              rows={2}
              maxLength={12000}
              disabled={sendMessage.isPending}
              className="max-h-40 min-h-[58px] w-full resize-y bg-transparent px-3 py-2 text-[15px] leading-7 text-[#303d39] outline-none placeholder:text-[#999b91] disabled:opacity-70"
              dir="auto"
              data-testid="input-chat-message"
            />
            <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-1">
              <span className="text-[11px] text-[#99988e]" data-testid="text-input-hint">
                {draft.length > 0 ? `${draft.length.toLocaleString('ar')} / ١٢٬٠٠٠` : 'Enter للإرسال · Shift + Enter لسطر جديد'}
              </span>
              <button
                type="submit"
                disabled={!draft.trim() || !canSend}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#b84f38] px-4 text-[13px] font-semibold text-[#fff8ef] shadow-sm transition-all hover:bg-[#a94531] disabled:cursor-not-allowed disabled:bg-[#d7c9bc] disabled:text-[#f8f4ed] disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b84f38] focus-visible:ring-offset-2"
                data-testid="button-send-message"
              >
                {sendMessage.isPending ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowUp size={16} />}
                <span>{sendMessage.isPending ? 'جارٍ الإرسال' : 'إرسال'}</span>
              </button>
            </div>
          </form>
          <p className="mt-3 text-center text-[10px] leading-5 text-[#99978e]" data-testid="text-assistant-disclaimer">
            راجع الأمثلة قبل استخدامها، ولا تشارك مفاتيح أو بيانات سرية.
          </p>
        </section>
      </div>
      <footer className="relative z-[1] hidden shrink-0 justify-center pb-4 text-[10px] tracking-wide text-[#aaa69a] sm:flex">
        <span>شرح عربي واضح · أمثلة قابلة للنسخ · استخدام مسؤول</span>
      </footer>
    </main>
  );
}

function Router() {
  return (
    // Keep a shared shell (sidebar, navbar) outside the boundary so it
    // survives a page crash.
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

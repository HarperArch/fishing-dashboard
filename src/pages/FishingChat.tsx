import { useState, useRef, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { Send, ExternalLink, WifiOff } from 'lucide-react';
import type { ChatMessage } from '../types';
import { newId } from '../lib/storage';
import { useAuthedFetch } from '../lib/useAuthedFetch';
import { useAppState } from '../context/AppState';
import { IconButton, Notice, PageHeader } from '../components/ui';

const RESET_MARKER = '[[FISH_RESET]]';
const SOURCES_MARKER = '[[FISH_SOURCES]]';

// Matches the limit in api/fishing-chat.ts.
const MAX_QUESTION_CHARS = 1000;

const SUGGESTED_QUESTIONS = [
  "What's the slot size for redfish right now?",
  'Best lure for snook at night?',
  'Why does moving tide matter?',
];

// The assistant writes light markdown (bold via **text**); render just that
// rather than pulling in a full markdown library for one construct.
function renderContent(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );
}

export function FishingChat() {
  const { user } = useUser();
  const authedFetch = useAuthedFetch();
  const [searchParams] = useSearchParams();
  const { chatMessages: messages, setChatMessages: setMessages } = useAppState();
  const [input, setInput] = useState(() => searchParams.get('q') ?? '');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length === 0) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, streaming]);

  const send = async (question = input) => {
    const text = question.trim().slice(0, MAX_QUESTION_CHARS);
    if (!text || streaming) return;

    const userMsg: ChatMessage = { id: newId(), role: 'user', content: text, createdAt: new Date().toISOString() };
    const nextMessages = [...messages, userMsg];
    const assistantId = newId();
    setMessages([...nextMessages, { id: assistantId, role: 'assistant', content: '', createdAt: new Date().toISOString() }]);
    setInput('');
    setError(null);
    setStreaming(true);

    try {
      const res = await authedFetch('/api/fishing-chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages.map((m) => ({ role: m.role, content: m.content })) }),
      });
      if (res.status === 429) {
        const data = await res.json();
        setError(data.error);
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        return;
      }
      if (!res.ok || !res.body) throw new Error('Request failed');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let full = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });

        const sourcesIdx = full.indexOf(SOURCES_MARKER);
        const beforeSources = sourcesIdx >= 0 ? full.slice(0, sourcesIdx) : full;
        // Only show text after the last reset — anything before it was
        // narration ahead of a tool call, not the final answer.
        const lastReset = beforeSources.lastIndexOf(RESET_MARKER);
        const displayText = lastReset >= 0 ? beforeSources.slice(lastReset + RESET_MARKER.length) : beforeSources;
        setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, content: displayText } : m)));
      }

      const sourcesIdx = full.indexOf(SOURCES_MARKER);
      if (sourcesIdx >= 0) {
        try {
          const sources = JSON.parse(full.slice(sourcesIdx + SOURCES_MARKER.length));
          setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, sources } : m)));
        } catch {
          // malformed trailer — leave the answer text as-is, just no source links
        }
      }
    } catch {
      setError("Couldn't reach the fishing assistant. Check your connection and try again.");
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
    } finally {
      setStreaming(false);
    }
  };

  return (
    // Fills the space between the header and the bottom nav: 10.75rem is the
    // header plus the page's own top and bottom padding.
    <div className="flex h-[calc(100svh-10.75rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col">
      <div className="flex items-end justify-between gap-2">
        <PageHeader lead="Ask the" title="Fishing Assistant" />
        <Link to="/reference" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent">
          <WifiOff size={16} /> Offline regs
        </Link>
      </div>
      <p className="mb-3 mt-1 text-xs text-ink-muted">Florida saltwater only. Always verify rules before keeping a fish.</p>

      <div className="flex-1 space-y-3 overflow-y-auto pb-3">
        {messages.length === 0 && (
          <div className="space-y-4">
            <Notice>
              <p>{user?.firstName ? `Welcome back, ${user.firstName}!` : 'Welcome!'} Ask about technique, species, gear or regulations.</p>
              <p className="mt-1 text-xs text-ink-muted">
                Regulation answers are looked up live from official Florida (FWC) sources and cited below the reply.
              </p>
            </Notice>
            <div className="flex flex-col items-start gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={streaming}
                  onClick={() => send(q)}
                  className="min-h-11 rounded-full bg-surface-2 px-4 py-2 text-left text-sm text-ink"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`min-w-0 max-w-[85%] rounded-3xl px-4 py-3 text-sm leading-relaxed ${
                m.role === 'user' ? 'rounded-br-lg bg-accent text-deep-950' : 'rounded-bl-lg bg-surface text-ink'
              }`}
            >
              <p className="whitespace-pre-wrap break-words">
                {m.content ? renderContent(m.content) : streaming ? 'Thinking…' : ''}
              </p>
              {m.sources && m.sources.length > 0 && (
                <div className="mt-2 border-t border-white/15 pt-1">
                  {m.sources.map((s) => (
                    <a
                      key={s.url}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-11 items-center gap-2 text-sm text-accent underline"
                    >
                      <ExternalLink size={14} className="shrink-0" />
                      <span className="truncate">{s.title}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {error && <Notice tone="warn">{error}</Notice>}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2 pt-2">
        <input
          aria-label="Your question"
          value={input}
          maxLength={MAX_QUESTION_CHARS}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Ask about fishing…"
          className="field"
        />
        <IconButton label="Send" onClick={() => send()} disabled={streaming || !input.trim()} className="bg-accent text-deep-950">
          <Send size={18} />
        </IconButton>
      </div>
    </div>
  );
}

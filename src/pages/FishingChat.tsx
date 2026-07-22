import { useState, useRef, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { Send, ExternalLink, ShieldAlert, WifiOff } from 'lucide-react';
import type { ChatMessage } from '../types';
import { newId } from '../lib/storage';
import { useAuthedFetch } from '../lib/useAuthedFetch';
import { useAppState } from '../context/AppState';

const RESET_MARKER = '[[FISH_RESET]]';
const SOURCES_MARKER = '[[FISH_SOURCES]]';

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
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streaming]);

  const send = async () => {
    const text = input.trim();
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
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? 'Request failed');
      }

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
    <div className="flex flex-col h-[calc(100svh-9rem)]">
      <div className="flex items-start gap-2 rounded-xl border border-deep-700 bg-deep-900/50 p-3 mb-2 text-xs text-sand-200/60">
        <ShieldAlert size={15} className="shrink-0 mt-0.5 text-sun-400" />
        <p>Ask about technique, species, gear, or regulations. Regulation answers are looked up live from official Florida (FWC) sources and cited below the reply — always verify before keeping a fish. Florida saltwater/intercoastal only.</p>
      </div>

      <Link
        to="/reference"
        className="flex items-center gap-1.5 text-xs text-sand-200/50 hover:text-sand-200/80 mb-3"
      >
        <WifiOff size={12} />
        No signal? View the offline regulations reference →
      </Link>

      <div className="flex-1 overflow-y-auto space-y-3 pb-3">
        {messages.length === 0 && (
          <div className="text-center py-8 space-y-2">
            <p className="text-sm text-sand-200/70">
              {user?.firstName ? `Welcome back, ${user.firstName}! 🎣` : 'Welcome! 🎣'}
            </p>
            <p className="text-sm text-sand-200/40">
              Ask anything about Florida saltwater fishing — "What's the slot size for redfish right now?", "Best lure for snook at night?", "Why does moving tide matter?"
            </p>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                m.role === 'user' ? 'bg-teal-400 text-deep-950' : 'bg-deep-900/70 border border-deep-700 text-sand-200'
              }`}
            >
              <p className="whitespace-pre-wrap break-words">
                {m.content ? renderContent(m.content) : streaming ? 'Thinking…' : ''}
              </p>
              {m.sources && m.sources.length > 0 && (
                <div className="mt-2 pt-2 border-t border-deep-700/60 space-y-1">
                  {m.sources.map((s) => (
                    <a
                      key={s.url}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-xs text-teal-300 underline"
                    >
                      <ExternalLink size={11} className="shrink-0" />
                      <span className="truncate">{s.title}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {error && <p className="text-sm text-sun-400">{error}</p>}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2 pt-2 border-t border-deep-800">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Ask about fishing…"
          className="flex-1 rounded-full border border-deep-700 bg-deep-900 px-4 py-2.5 text-sm text-sand-200 placeholder:text-sand-200/30"
        />
        <button
          onClick={send}
          disabled={streaming || !input.trim()}
          className="flex items-center justify-center rounded-full bg-teal-400 w-10 h-10 shrink-0 text-deep-950 disabled:opacity-40"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}

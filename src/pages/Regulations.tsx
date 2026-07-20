import { useState, useRef, useEffect } from 'react';
import { Send, ExternalLink, ShieldAlert } from 'lucide-react';
import type { ChatMessage } from '../types';
import { newId } from '../lib/storage';

interface ApiResponse {
  answer?: string;
  sources?: { url: string; title: string }[];
  error?: string;
}

export function Regulations() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = { id: newId(), role: 'user', content: text, createdAt: new Date().toISOString() };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/regulations-chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages.map((m) => ({ role: m.role, content: m.content })) }),
      });
      const data: ApiResponse = await res.json();
      if (!res.ok || data.error) throw new Error(data.error ?? 'Request failed');

      setMessages((prev) => [
        ...prev,
        { id: newId(), role: 'assistant', content: data.answer ?? '', sources: data.sources, createdAt: new Date().toISOString() },
      ]);
    } catch {
      setError("Couldn't reach the regulations assistant. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100svh-9rem)]">
      <div className="flex items-start gap-2 rounded-xl border border-deep-700 bg-deep-900/50 p-3 mb-3 text-xs text-sand-200/60">
        <ShieldAlert size={15} className="shrink-0 mt-0.5 text-sun-400" />
        <p>Answers are looked up live from official Florida (FWC) sources and cited below each reply — always verify before keeping a fish. Florida saltwater only.</p>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pb-3">
        {messages.length === 0 && (
          <p className="text-center text-sm text-sand-200/40 py-8">
            Ask about size limits, bag limits, seasons, or license requirements — e.g. "What's the slot size for redfish right now?"
          </p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                m.role === 'user' ? 'bg-teal-400 text-deep-950' : 'bg-deep-900/70 border border-deep-700 text-sand-200'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.content}</p>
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
        {loading && <p className="text-sm text-sand-200/40">Checking official sources…</p>}
        {error && <p className="text-sm text-sun-400">{error}</p>}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2 pt-2 border-t border-deep-800">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Ask a regulations question…"
          className="flex-1 rounded-full border border-deep-700 bg-deep-900 px-4 py-2.5 text-sm text-sand-200 placeholder:text-sand-200/30"
        />
        <button
          onClick={send}
          disabled={loading || !input.trim()}
          className="flex items-center justify-center rounded-full bg-teal-400 w-10 h-10 shrink-0 text-deep-950 disabled:opacity-40"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}

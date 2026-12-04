"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Message = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Solve step by step: 345 + 678 - 129",
  "Find the area of a rectangle with length 12 cm and breadth 7 cm",
  "What is photosynthesis? (Class 5 answer)",
  "Name the three states of matter with examples",
];

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(override?: string) {
    const text = (override ?? input).trim();
    if (!text || loading) return;

    const updated: Message[] = [...messages, { role: "user", content: text }];
    setMessages(updated);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updated }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed.");
      setMessages([...updated, { role: "assistant", content: data.reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-dvh flex-col bg-white font-serif text-slate-800">
      <header className="flex items-center justify-between bg-[#0b2545] px-4 py-3 text-white">
        <div>
          <h1 className="text-lg font-semibold leading-tight">TutorBuddy</h1>
          <p className="text-xs text-emerald-200">Your friendly maths and science tutor</p>
        </div>
        <button
          onClick={() => {
            setMessages([]);
            setError("");
          }}
          className="rounded border border-white/40 px-3 py-1 text-sm hover:bg-white/10"
        >
          New chat
        </button>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="mt-10 text-center">
            <p className="text-slate-500">Ask me a maths problem or a Class 5 science question.</p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => sendMessage(s)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-left text-sm hover:border-emerald-700 hover:bg-emerald-50"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[88%] rounded-lg px-4 py-2 ${
                m.role === "user"
                  ? "bg-emerald-700 text-white"
                  : "border border-slate-200 bg-slate-50"
              }`}
            >
              {m.role === "user" ? (
                <p className="whitespace-pre-wrap">{m.content}</p>
              ) : (
                <div className="md">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="animate-pulse rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-slate-500">
              Thinking...
            </div>
          </div>
        )}

        {error && (
          <div className="rounded border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
        <div ref={bottomRef} />
      </main>

      <footer className="border-t border-slate-200 p-4">
        <div className="mx-auto flex max-w-3xl gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            rows={1}
            placeholder="Type your message... (Enter to send)"
            className="flex-1 resize-none rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-700 focus:outline-none"
          />
          <button
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
            className="rounded-lg bg-[#0b2545] px-5 py-2 text-white hover:bg-[#13396b] disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </footer>
    </div>
  );
}

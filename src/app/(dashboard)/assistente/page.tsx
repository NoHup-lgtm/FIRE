"use client";
import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Message {
  role: "user" | "assistant";
  content: string;
}

// ─── Quick prompts para iniciantes ───────────────────────────────────────────
const QUICK_PROMPTS = [
  { label: "💰 Onde investir R$ 500/mês?", text: "Tenho R$ 500 por mês para investir. Sou iniciante. Por onde começo?" },
  { label: "📊 Como funciona a renda passiva?", text: "Como posso viver de renda passiva com dividendos? Quanto preciso ter investido?" },
  { label: "🎯 Qual meu número FIRE?", text: "Me ajuda a calcular meu número FIRE com base no meu perfil financeiro." },
  { label: "🏦 Onde comprar Tesouro Direto?", text: "Como compro Tesouro Direto? Qual corretora usar? É seguro?" },
  { label: "📈 Renda fixa vs variável", text: "Qual a diferença entre renda fixa e renda variável? O que é melhor para mim?" },
  { label: "🏢 O que são FIIs?", text: "O que são Fundos Imobiliários (FIIs)? Vale a pena investir?" },
];

// ─── Componente de mensagem com markdown ─────────────────────────────────────
function ChatMessage({ message }: { message: Message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      {/* Avatar */}
      <div
        className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-sm font-bold"
        style={{
          background: isUser
            ? "linear-gradient(135deg, #7c3aed, #f97316)"
            : "linear-gradient(135deg, #22d3a0, #3b82f6)",
        }}
      >
        {isUser ? "V" : "🤖"}
      </div>

      {/* Bubble */}
      <div
        className="max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed"
        style={
          isUser
            ? {
                background: "linear-gradient(135deg, rgba(124,58,237,0.25), rgba(249,115,22,0.15))",
                border: "1px solid rgba(124,58,237,0.3)",
                color: "#f0f0f5",
              }
            : {
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "#e8e8f0",
              }
        }
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="prose-dark">
            <ReactMarkdown
              components={{
                h2: ({ children }) => (
                  <h2 style={{ color: "#a78bfa", fontWeight: 800, fontSize: "0.95rem", marginBottom: "0.5rem", marginTop: "0.75rem" }}>
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 style={{ color: "#c4b5fd", fontWeight: 700, fontSize: "0.88rem", marginBottom: "0.3rem", marginTop: "0.6rem" }}>
                    {children}
                  </h3>
                ),
                strong: ({ children }) => (
                  <strong style={{ color: "#f97316", fontWeight: 700 }}>{children}</strong>
                ),
                ul: ({ children }) => (
                  <ul style={{ paddingLeft: "1.2rem", marginBottom: "0.5rem", marginTop: "0.25rem" }}>{children}</ul>
                ),
                ol: ({ children }) => (
                  <ol style={{ paddingLeft: "1.2rem", marginBottom: "0.5rem", marginTop: "0.25rem" }}>{children}</ol>
                ),
                li: ({ children }) => (
                  <li style={{ color: "#d4d4e8", marginBottom: "0.2rem" }}>{children}</li>
                ),
                p: ({ children }) => (
                  <p style={{ marginBottom: "0.5rem", color: "#e8e8f0" }}>{children}</p>
                ),
                code: ({ children }) => (
                  <code
                    style={{
                      background: "rgba(124,58,237,0.2)",
                      color: "#c4b5fd",
                      padding: "0.1rem 0.4rem",
                      borderRadius: "4px",
                      fontSize: "0.82rem",
                      fontFamily: "monospace",
                    }}
                  >
                    {children}
                  </code>
                ),
                blockquote: ({ children }) => (
                  <blockquote
                    style={{
                      borderLeft: "3px solid #f97316",
                      paddingLeft: "0.75rem",
                      color: "#8888aa",
                      marginLeft: 0,
                      fontStyle: "italic",
                    }}
                  >
                    {children}
                  </blockquote>
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Typing indicator ─────────────────────────────────────────────────────────
function TypingIndicator() {
  return (
    <div className="flex gap-3">
      <div
        className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-sm"
        style={{ background: "linear-gradient(135deg, #22d3a0, #3b82f6)" }}
      >
        🤖
      </div>
      <div
        className="px-4 py-3 rounded-2xl flex items-center gap-1.5"
        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-2 h-2 rounded-full"
            style={{
              background: "#a78bfa",
              animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Página principal ─────────────────────────────────────────────────────────
export default function AssistentePage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Olá! 👋 Sou o **FinBot**, seu assistente financeiro especialista.\n\nEstou aqui para te ajudar a:\n- 📊 Entender onde e como investir\n- 🧮 Calcular quanto você precisa para viver de renda\n- 🎯 Traçar um plano para atingir a independência financeira\n- 🏦 Orientar onde comprar cada tipo de ativo\n\nPode perguntar qualquer coisa, desde o básico até estratégias avançadas. Use os atalhos abaixo ou escreva sua dúvida! 🚀",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(text?: string) {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    const userMsg: Message = { role: "user", content };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistente", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        const errMsg = data.error ?? "Erro ao conectar com a IA.";
        if (errMsg.includes("OPENAI_API_KEY")) setApiKeyMissing(true);
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: `❌ ${errMsg}` },
        ]);
      } else {
        setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "❌ Erro de conexão. Verifique sua internet e tente novamente." },
      ]);
    }

    setLoading(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-88px)]">
      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-6px); }
        }
      `}</style>

      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center text-base"
              style={{ background: "linear-gradient(135deg, #22d3a0, #3b82f6)" }}
            >
              🤖
            </div>
            <h1 className="text-2xl font-black text-white">FinBot</h1>
            <span
              className="text-xs font-bold px-2 py-0.5 rounded-full"
              style={{ background: "rgba(34,211,160,0.15)", color: "#22d3a0", border: "1px solid rgba(34,211,160,0.3)" }}
            >
              IA Ativa
            </span>
          </div>
          <p className="text-xs" style={{ color: "#55556a" }}>
            Especialista em investimentos, FIRE e mercado financeiro brasileiro
          </p>
        </div>

        {/* Clear button */}
        {messages.length > 1 && (
          <button
            onClick={() =>
              setMessages([
                {
                  role: "assistant",
                  content: "Conversa reiniciada. Como posso te ajudar? 😊",
                },
              ])
            }
            className="text-xs px-3 py-1.5 rounded-xl font-medium transition-colors"
            style={{ background: "rgba(255,255,255,0.05)", color: "#8888aa", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            Limpar chat
          </button>
        )}
      </div>

      {/* API Key missing warning */}
      {apiKeyMissing && (
        <div
          className="mb-4 p-4 rounded-xl text-sm flex-shrink-0"
          style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.25)", color: "#f87171" }}
        >
          <strong>⚠️ OPENAI_API_KEY não configurada.</strong>{" "}
          Adicione{" "}
          <code
            style={{ background: "rgba(248,113,113,0.15)", padding: "0.1rem 0.4rem", borderRadius: 4 }}
          >
            OPENAI_API_KEY=sk-...
          </code>{" "}
          no seu arquivo <code style={{ background: "rgba(248,113,113,0.15)", padding: "0.1rem 0.4rem", borderRadius: 4 }}>.env</code>{" "}
          e reinicie o servidor.
        </div>
      )}

      {/* Quick prompts */}
      <div className="flex gap-2 flex-wrap mb-4 flex-shrink-0">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p.label}
            onClick={() => sendMessage(p.text)}
            disabled={loading}
            className="text-xs px-3 py-1.5 rounded-xl font-medium transition-all"
            style={{
              background: "rgba(124,58,237,0.1)",
              border: "1px solid rgba(124,58,237,0.2)",
              color: "#c4b5fd",
              opacity: loading ? 0.5 : 1,
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Messages area */}
      <div
        className="flex-1 overflow-y-auto rounded-2xl p-4 space-y-4 min-h-0"
        style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        {messages.map((msg, i) => (
          <ChatMessage key={i} message={msg} />
        ))}
        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="mt-4 flex-shrink-0">
        <div
          className="flex gap-3 items-end rounded-2xl p-3"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Pergunte sobre investimentos, FIRE, dividendos... (Enter para enviar)"
            rows={1}
            disabled={loading}
            className="flex-1 resize-none bg-transparent text-sm outline-none py-1"
            style={{
              color: "#f0f0f5",
              maxHeight: "120px",
              lineHeight: "1.5",
              minHeight: "24px",
            }}
            onInput={(e) => {
              const t = e.currentTarget;
              t.style.height = "auto";
              t.style.height = Math.min(t.scrollHeight, 120) + "px";
            }}
          />
          <button
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all"
            style={{
              background:
                loading || !input.trim()
                  ? "rgba(124,58,237,0.2)"
                  : "linear-gradient(135deg, #7c3aed, #f97316)",
              opacity: loading || !input.trim() ? 0.5 : 1,
            }}
          >
            {loading ? (
              <div
                className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin"
                style={{ borderColor: "#a78bfa", borderTopColor: "transparent" }}
              />
            ) : (
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </div>
        <p className="text-xs text-center mt-2" style={{ color: "#3a3a4a" }}>
          FinBot pode cometer erros. Consulte um assessor para decisões importantes.
        </p>
      </div>
    </div>
  );
}

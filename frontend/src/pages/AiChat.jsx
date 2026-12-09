import { useEffect, useState } from "react";
import { Bot, Check, Copy, RotateCcw, Send, Sparkles } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { askAI } from "@/services/aiApi";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const SUGGESTED_PROMPTS = [
  "Compare 2+1 Sleeper vs 2+2 AC coach layouts for overnight corridors.",
  "What rules must a bus and route satisfy before scheduling a trip?",
  "How should intermediate stops and boarding points be organized?",
];

const AiChat = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [message, setMessage] = useState(
    () => searchParams.get("prompt") || ""
  );
  const [messages, setMessages] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    const incomingPrompt = searchParams.get("prompt");
    if (incomingPrompt) {
      setMessage(incomingPrompt);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const sendQuestion = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
      at: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setMessage("");
    setLoading(true);
    setErrorMsg("");

    try {
      const response = await askAI(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: response.answer || "No response returned.",
          at: new Date(),
        },
      ]);
    } catch (error) {
      setErrorMsg(
        error.response?.data?.message ||
          error.message ||
          "Unable to generate AI response."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendQuestion(message);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendQuestion(message);
    }
  };

  const copyAnswer = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="eyebrow inline-flex items-center gap-1.5">
          <Sparkles size={13} />
          Gemini Transit AI
        </p>
        <h1 className="page-title mt-2">AI Transit Assistant</h1>
        <p className="mt-1.5 text-sm text-[#5c5156]">
          Ask questions about fleet operations, coach seat matrices, routes, and
          scheduling rules.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Bot className="size-5 text-[#f39419]" />
              Transit Operations Console
            </CardTitle>
            <CardDescription>
              Rate-limited to 5 requests per minute · Sanitized text output
            </CardDescription>
          </div>
          {messages.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setMessages([]);
                setErrorMsg("");
              }}
            >
              <RotateCcw size={14} />
              Clear thread
            </Button>
          )}
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Prompt Chips */}
          {messages.length === 0 && (
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendQuestion(prompt)}
                  className="focus-ring rounded-full border border-[rgba(29,26,28,0.12)] bg-[#fdf0e7] px-3.5 py-1.5 text-left text-xs font-medium text-[#1d1a1c] transition-colors hover:bg-[#1d1a1c] hover:text-white"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Conversation Thread */}
          {messages.length > 0 && (
            <div className="max-h-[420px] space-y-3 overflow-y-auto rounded-2xl border border-[rgba(29,26,28,0.08)] bg-[#fdf6f1] p-4">
              {messages.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex ${
                    entry.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      entry.role === "user"
                        ? "bg-[#1d1a1c] text-white"
                        : "border border-[rgba(29,26,28,0.1)] bg-white text-[#1d1a1c] shadow-xs"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{entry.text}</p>
                    {entry.role === "assistant" && (
                      <div className="mt-2 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => copyAnswer(entry.id, entry.text)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8a7f83] hover:text-[#1d1a1c]"
                        >
                          {copiedId === entry.id ? (
                            <>
                              <Check size={12} className="text-[#15803d]" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs font-medium text-[#5c5156]">
                  <span className="size-2 animate-ping rounded-full bg-[#f39419]" />
                  <span>Transit AI is thinking…</span>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-[#ff4d5e]/35 bg-[#ff4d5e]/10 px-4 py-3 text-sm text-[#be123c]"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about coach seat layouts, corridor rules, or schedule setup… (Enter to send, Shift+Enter for newline)"
              rows={3}
              className="w-full resize-none rounded-2xl border border-[rgba(29,26,28,0.14)] bg-white p-3.5 text-sm text-[#1d1a1c] placeholder:text-[#8a7f83] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d1a1c]"
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#8a7f83]">
                Press Enter to send
              </span>
              <Button
                type="submit"
                variant="default"
                disabled={loading || !message.trim()}
              >
                <Send size={15} />
                {loading ? "Generating…" : "Ask AI"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AiChat;

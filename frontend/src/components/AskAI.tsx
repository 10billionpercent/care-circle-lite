import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  PaperPlaneTiltIcon,
  SparkleIcon,
  XIcon,
  ClockCounterClockwiseIcon,
} from "@phosphor-icons/react";
import Dropdown from "./Dropdown";
import type { CareRecipient } from "../types";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000";

const REVEAL_INTERVAL = 40;
const CHARACTERS_PER_TICK = 2;

type Message = {
  id: number;
  question: string;
  answer: string;
  status: string;
};

type Props = {
  recipients: CareRecipient[];
  initialRecipientId?: string;
    onClose: () => void;
};

export default function AskAI({
  recipients,
  initialRecipientId,
  onClose,
}: Props) {
  const [recipientId, setRecipientId] = useState(
    initialRecipientId ?? recipients[0]?.id ?? ""
  );
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [messageId, setMessageId] = useState(0);
  const conversationRef = useRef<HTMLDivElement>(null);

  const navigate = useNavigate();

  useEffect(() => {
  const container = conversationRef.current;

  if (container) {
    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth",
    });
  }
}, [messages]);

  const recipientOptions = recipients.map((recipient) => ({
    value: recipient.id,
    label: recipient.name,
  }));

  function updateMessage(id: number, updates: Partial<Message>) {
    setMessages((current) =>
      current.map((message) =>
        message.id === id ? { ...message, ...updates } : message
      )
    );
  }

  async function sendMessage() {
    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || !recipientId || loading) return;

    const currentId = messageId + 1;
    setMessageId(currentId);
    setQuestion("");
    setLoading(true);

    setMessages((current) => [
      ...current,
      {
        id: currentId,
        question: trimmedQuestion,
        answer: "",
        status: "",
      },
    ]);

    let pendingText = "";
    let streamFinished = false;
    let revealInterval: ReturnType<typeof setInterval> | undefined;
    let finishReveal: (() => void) | undefined;

    const revealFinished = new Promise<void>((resolve) => {
      finishReveal = resolve;
    });

    function revealNextChunk() {
      if (pendingText) {
        const chunk = pendingText.slice(0, CHARACTERS_PER_TICK);
        pendingText = pendingText.slice(CHARACTERS_PER_TICK);
        setMessages((current) =>
          current.map((message) =>
            message.id === currentId
              ? { ...message, answer: message.answer + chunk }
              : message
          )
        );
      }

      if (streamFinished && !pendingText) {
        if (revealInterval) {
          clearInterval(revealInterval);
          revealInterval = undefined;
        }

        finishReveal?.();
      }
    }

    try {
      const response = await fetch(`${API_URL}/assistant/ask`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipient_id: recipientId,
          question: trimmedQuestion,
        }),
      });

      if (!response.ok) {
        throw new Error(
          `HTTP ${response.status}: ${await response.text()}`
        );
      }

      if (!response.body) {
        throw new Error("Response stream is unavailable.");
      }

      revealInterval = setInterval(revealNextChunk, REVEAL_INTERVAL);

      const reader = response.body.getReader();
const decoder = new TextDecoder();
let buffer = "";

while (true) {
  const { done, value } = await reader.read();

  if (done) {
    buffer += decoder.decode();
    break;
  }

  buffer += decoder.decode(value, { stream: true });

  // Split complete SSE events, supporting both LF and CRLF
  const events = buffer.split(/\r?\n\r?\n/);
  buffer = events.pop() ?? "";

  for (const event of events) {
    const lines = event.split(/\r?\n/);

    const eventName = lines
      .find((line) => line.startsWith("event:"))
      ?.slice(6)
      .trim();

    const dataLine = lines
      .find((line) => line.startsWith("data:"))
      ?.slice(5)
      .trim();

    if (!dataLine) continue;

    const data = JSON.parse(dataLine);

    if (eventName === "token") {
      pendingText += data.text;
    }

    if (eventName === "done") {
      updateMessage(currentId, {
        status: `Completed · ${data.model} · ${data.latency_ms}ms`,
      });
    }

    if (eventName === "error") {
      updateMessage(currentId, {
        status: `Error: ${data.message}`,
      });
    }
  }
}
    } catch (error) {
      updateMessage(currentId, {
        status:
          error instanceof Error
            ? error.message
            : "Something went wrong.",
      });
    } finally {
      streamFinished = true;

      if (revealInterval) {
        await revealFinished;
      } else if (pendingText) {
        setMessages((current) =>
          current.map((message) =>
            message.id === currentId
              ? { ...message, answer: message.answer + pendingText }
              : message
          )
        );
        pendingText = "";
      }

      setLoading(false);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  }

return (
<section
  className={`flex flex-col overflow-hidden rounded-2xl border border-border bg-surface ${
    messages.length > 0 ? "h-[400px]" : "h-auto"
  }`}
>    {/* Header */}
    {/* Header */}
<div className="flex shrink-0 items-center justify-between px-4 pt-4 sm:px-5">
  <div className="flex items-center gap-2">
    <SparkleIcon size={18} weight="fill" className="text-sage" />
    <p className="text-xs font-semibold uppercase tracking-wider text-sage">
      Ask AI
    </p>
  </div>

  <button
    type="button"
    onClick={onClose}
    aria-label="Close Ask AI"
    className="rounded-lg p-1.5 text-text-muted transition hover:bg-surface-hover hover:text-text-primary"
  >
    <XIcon size={18} />
  </button>
</div>

  {/* Conversation: only exists when there's something to show */}
{messages.length > 0 && (
  <div
    ref={conversationRef}
    className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5"
  >
    {messages.map((message) => (
      <div key={message.id} className="space-y-4">
        {/* User message */}
        <div className="flex justify-end">
          <div className="max-w-[85%] rounded-2xl rounded-br-md bg-sage px-4 py-3 text-sm text-background">
            {message.question}
          </div>
        </div>

        {/* AI response */}
        {(message.answer || message.status) && (
          <div className="space-y-2">
            {message.answer && (
              <div className="whitespace-pre-wrap text-sm leading-6 text-text-primary">
                {message.answer}
              </div>
            )}

            {message.status && (
              <p className="text-xs text-text-muted">{message.status}</p>
            )}
          </div>
        )}

        {loading &&
          message.id === messageId &&
          !message.answer &&
          !message.status && (
            <p className="text-sm text-text-muted">
              CareCircle is thinking...
            </p>
          )}
      </div>
    ))}
  </div>
)}

    {/* Bottom composer: pinned */}
<div
  className={`shrink-0 bg-surface p-3 sm:p-4 ${
    messages.length > 0 ? "border-t border-border" : ""
  }`}
>      <div className="flex items-end gap-2 rounded-2xl border border-border bg-background p-2 transition focus-within:border-sage">
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
          rows={2}
          placeholder="Ask anything about their care..."
          className="min-h-10 max-h-24 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-text-primary outline-none placeholder:text-text-muted disabled:opacity-60"
        />

        <button
          type="button"
          onClick={sendMessage}
          disabled={loading || !question.trim() || !recipientId}
          aria-label="Send message"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage text-background transition hover:bg-sage-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          <PaperPlaneTiltIcon size={19} weight="fill" />
        </button>
      </div>

      {/* Recipient selector */}
     {/* Recipient selector + Logs */}
<div className="mt-2 flex items-center justify-between gap-3">
  <div className="flex min-w-0 items-center gap-2">
    <span className="shrink-0 text-xs text-text-muted">For</span>

    <div className="w-48 max-w-full">
      <Dropdown
        value={recipientId}
        options={recipientOptions}
        onChange={setRecipientId}
        disabled={loading}
        placeholder="Choose recipient"
      />
    </div>
  </div>

  <button
    type="button"
    onClick={() => navigate("/logs")}
    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs text-text-secondary transition hover:bg-surface-hover hover:text-sage"
  >
    <ClockCounterClockwiseIcon size={16} />
    Logs
  </button>
</div>
    </div>
  </section>
);
}

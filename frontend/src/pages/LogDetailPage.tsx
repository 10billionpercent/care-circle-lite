
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeftIcon,
} from "@phosphor-icons/react";
import { getInteractionLog } from "../services/assistant";
import type { AIInteractionDetail } from "../types";

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "full",
    timeStyle: "short",
  });
}

export default function LogDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [log, setLog] = useState<AIInteractionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadLog() {
      if (!id) {
        setError("Invalid interaction ID.");
        setLoading(false);
        return;
      }

      try {
        const data = await getInteractionLog(id);
        setLog(data);
      } catch (err) {
        console.error(err);
        setError("Couldn't load this interaction.");
      } finally {
        setLoading(false);
      }
    }

    loadLog();
  }, [id]);

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-text-secondary">
        Loading interaction...
      </div>
    );
  }

  if (error || !log) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate("/logs")}
          className="inline-flex items-center gap-2 text-sm text-text-secondary transition hover:text-text-primary"
        >
          <ArrowLeftIcon size={16} />
          Back to logs
        </button>

        <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-red-400">
          {error || "Interaction not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back */}
      <button
        type="button"
        onClick={() => navigate("/logs")}
        className="inline-flex items-center gap-2 text-sm text-text-secondary transition hover:text-text-primary"
      >
        <ArrowLeftIcon size={16} />
        Back to logs
      </button>

      {/* Header */}
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-sage">
          AI activity
        </p>

        <h1 className="mt-1 font-display text-3xl text-text-primary sm:text-4xl">
          Interaction Detail
        </h1>

        <p className="mt-2 text-sm text-text-secondary">
          {formatDate(log.created_at)}
        </p>
      </header>

      {/* Metadata */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center gap-2 text-xs text-text-muted">
            Model
          </div>

          <p className="mt-2 break-all text-sm font-medium text-text-primary">
            {log.model}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center gap-2 text-xs text-text-muted">
            Response latency
          </div>

          <p className="mt-2 text-sm font-medium text-text-primary">
            {log.latency_ms}ms
          </p>
        </div>
      </div>

      {/* Question */}
      <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            User question
          </h2>
        </div>

        <p className="whitespace-pre-wrap text-sm leading-6 text-text-primary">
          {log.question}
        </p>
      </section>

      {/* Answer */}
      <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-muted">
          AI response
        </h2>

        <div className="whitespace-pre-wrap text-sm leading-6 text-text-primary">
          {log.answer || "No response recorded."}
        </div>
      </section>

      {/* Context */}
      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="border-b border-border px-4 py-4 sm:px-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            Context sent to AI
          </h2>

          <p className="mt-1 text-xs text-text-secondary">
            Information available to the assistant during this interaction.
          </p>
        </div>

        <pre className="max-h-[500px] overflow-auto p-4 text-xs leading-5 text-text-secondary sm:p-5">
          {JSON.stringify(log.context, null, 2)}
        </pre>
      </section>
    </div>
  );
}

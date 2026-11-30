
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  SparkleIcon,
} from "@phosphor-icons/react";
import { getInteractionLogs } from "../services/assistant";
import type { AIInteractionLog } from "../types";

const PAGE_SIZE = 20;

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function LogsPage() {
  const navigate = useNavigate();

  const [logs, setLogs] = useState<AIInteractionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getInteractionLogs(
        PAGE_SIZE,
        page * PAGE_SIZE
      );
      setLogs(data);
    } catch (err) {
      console.error(err);
      setError("Couldn't load AI interaction logs.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-sage">
          AI activity
        </p>

        <h1 className="mt-1 font-display text-3xl text-text-primary sm:text-4xl">
          Interaction Logs
        </h1>

        <p className="mt-2 text-sm text-text-secondary">
          A history of conversations handled by CareCircle AI.
        </p>
      </header>

      {/* Logs */}
      <section className="overflow-hidden rounded-2xl border border-border">
        {/* Table header */}

        {loading ? (
          <div className="flex min-h-48 items-center justify-center">
            <p className="text-sm text-text-secondary">
              Loading interactions...
            </p>
          </div>
        ) : error ? (
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 px-4 text-center">
            <p className="text-sm text-red-400">{error}</p>

            <button
              type="button"
              onClick={loadLogs}
              className="rounded-lg border border-border px-3 py-2 text-sm text-text-primary transition hover:bg-surface-hover"
            >
              Retry
            </button>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 px-4 text-center">
            <SparkleIcon size={28} className="text-text-muted" />

            <div>
              <p className="text-sm font-medium text-text-primary">
                No interactions yet
              </p>
              <p className="mt-1 text-sm text-text-muted">
                AI conversations will appear here.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border bg-background/40">
                    <th className="px-5 py-3 text-xs font-medium text-text-muted">
                      Question
                    </th>
                    <th className="px-5 py-3 text-xs font-medium text-text-muted">
                      Model
                    </th>
                    <th className="px-5 py-3 text-xs font-medium text-text-muted">
                      Latency
                    </th>
                    <th className="px-5 py-3 text-xs font-medium text-text-muted">
                      Date
                    </th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>

                <tbody>
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      onClick={() => navigate(`/logs/${log.id}`)}
                      className="cursor-pointer border-b border-border-subtle transition last:border-b-0"
                    >
                      <td className="max-w-[420px] px-5 py-4">
                        <p className="truncate text-sm text-text-primary">
                          {log.question}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1 text-xs text-text-secondary">
                          {log.model}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 text-sm text-text-secondary">
                          {log.latency_ms}ms
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-text-muted">
                        {formatDate(log.created_at)}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <ArrowRightIcon
                          size={16}
                          className="ml-auto text-text-muted"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-border-subtle md:hidden">
              {logs.map((log) => (
                <button
                  key={log.id}
                  type="button"
                  onClick={() => navigate(`/logs/${log.id}`)}
                  className="flex w-full flex-col gap-3 px-4 py-4 text-left transition hover:bg-surface-hover/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="line-clamp-3 text-sm leading-5 text-text-primary">
                      {log.question}
                    </p>

                    <ArrowRightIcon
                      size={16}
                      className="mt-0.5 shrink-0 text-text-muted"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1 text-xs text-text-secondary">
                      {log.model}
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
                      {log.latency_ms}ms
                    </span>

                    <span className="text-xs text-text-muted">
                      {formatDate(log.created_at)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}

        {/* Pagination */}
        {!loading && !error && logs.length > 0 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3 sm:px-5">
            <span className="text-xs text-text-muted">
              Page {page + 1}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(0, current - 1))}
                disabled={page === 0}
                className="flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-sm text-text-secondary transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowLeftIcon size={15} />
                Previous
              </button>

              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={logs.length < PAGE_SIZE}
                className="flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-sm text-text-secondary transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-30"
              >
                Next
                <ArrowRightIcon size={15} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

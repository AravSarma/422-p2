/** Small shared presentational helpers used across views. */
import type { ReactNode } from "react";
import type { MatchOutcome } from "../services/ApiClient";

// ---------- Class-name tokens ----------

const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";
const disabled = "disabled:cursor-not-allowed disabled:opacity-60";
/** Shared by every button; each variant adds its own radius, weight, padding and colours. */
const base = `inline-flex items-center justify-center gap-2 text-sm ${focusRing} ${disabled}`;
const large = `${base} rounded-lg font-semibold px-4 py-2.5`;
const compact = `${base} rounded-md px-3 py-1.5`;

export const btn = {
  primary: `${large} bg-brand-700 text-white shadow-sm hover:bg-brand-800 focus-visible:outline-brand-700`,
  secondary: `${large} border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 focus-visible:outline-brand-700`,
  /** White button for use on the dark brand header / hero. */
  onDark: `${large} bg-white text-brand-800 hover:bg-brand-50 focus-visible:outline-white`,
  /** Outlined button for use on the dark brand hero. */
  onDarkOutline: `${large} border border-white/60 text-white hover:bg-white/10 focus-visible:outline-white`,
  small: `${compact} border border-slate-300 bg-white font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-brand-700`,
  /** Outlined red — the first, reversible step of a destructive action. */
  danger: `${base} rounded-lg border border-red-300 bg-white px-3 py-2 font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-red-700`,
  /** Solid red — the final "yes, really" step. */
  dangerSolid: `${compact} bg-red-700 font-semibold text-white hover:bg-red-800 focus-visible:outline-red-700`,
};

export const inputCls =
  "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-500 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30";

export const labelCls = "mb-1 block text-sm font-medium text-slate-800";

// ---------- Layout ----------

export function Card({
  title,
  action,
  children,
  className = "",
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-lg font-bold text-slate-900">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="text-sm text-slate-600">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** Label + control + optional inline error, wired up for screen readers. */
export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-err`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** Props to spread on an input so it announces the error rendered by <Field>. */
export function errorProps(id: string, error?: string) {
  return { "aria-invalid": !!error, "aria-describedby": error ? `${id}-err` : undefined };
}

// ---------- Feedback ----------

export type Status = { kind: "error" | "success"; msg: string } | null;

export function Alert({ kind, children }: { kind: "error" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-800",
    success: "border-brand-100 bg-brand-50 text-brand-900",
    info: "border-slate-200 bg-slate-50 text-slate-800",
  }[kind];
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`rounded-lg border px-3 py-2 text-sm ${styles}`}>
      {children}
    </div>
  );
}

export function StatusAlert({ status }: { status: Status }) {
  return status ? <Alert kind={status.kind}>{status.msg}</Alert> : null;
}

export function ErrorWithRetry({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Alert kind="error">
      {message}{" "}
      <button type="button" className="font-semibold underline" onClick={onRetry}>
        Retry
      </button>
    </Alert>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <p className="flex items-center gap-2 py-4 text-sm text-slate-600" role="status">
      <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-brand-700" />
      {label}
    </p>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-3 text-sm text-slate-600">{children}</p>;
}

/**
 * Two-step delete: a plain button that turns into "Confirm / Keep".
 * The parent owns which row is being confirmed so only one is open at a time.
 */
export function ConfirmDelete({
  confirming,
  busy = false,
  label = "Delete",
  confirmLabel = "Confirm delete",
  prompt,
  onStart,
  onConfirm,
  onCancel,
  danger = false,
}: {
  confirming: boolean;
  busy?: boolean;
  label?: string;
  confirmLabel?: string;
  prompt?: string;
  onStart: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  /** Use the outlined red style for the initial button (for heavier actions). */
  danger?: boolean;
}) {
  if (!confirming) {
    return (
      <button type="button" className={danger ? btn.danger : btn.small} onClick={onStart}>
        {label}
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {prompt && <span className="text-sm text-slate-700">{prompt}</span>}
      <button type="button" className={btn.dangerSolid} disabled={busy} onClick={onConfirm}>
        {busy ? "Working…" : confirmLabel}
      </button>
      <button type="button" className={btn.small} onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}

// ---------- Errors ----------

export function errorMessage(err: unknown, fallback = "Something went wrong."): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

// ---------- Dates ----------

/**
 * Parse backend timestamps.
 * - Event times are local ISO strings with a "T" ("2026-12-03T18:00:00").
 * - SQLite `datetime('now')` columns (created_at, played_at) are UTC with a
 *   space and no zone ("2026-11-27 21:04:11"), so they get a "Z" appended.
 */
export function parseDate(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(value)) {
    return new Date(`${value.replace(" ", "T")}Z`);
  }
  return new Date(value);
}

const time = (value: string) => parseDate(value).getTime();

/** Sort comparators for objects with a timestamp field. */
export const oldestFirst =
  <K extends string>(key: K) =>
  (a: Record<K, string>, b: Record<K, string>) =>
    time(a[key]) - time(b[key]);

export const newestFirst =
  <K extends string>(key: K) =>
  (a: Record<K, string>, b: Record<K, string>) =>
    time(b[key]) - time(a[key]);

export function isPast(value: string, graceMs = 0): boolean {
  return time(value) < Date.now() - graceMs;
}

export function formatEventDate(value: string): string {
  const d = parseDate(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatShortDate(value: string): string {
  const d = parseDate(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

// ---------- Chess ----------

export function outcomeLabel(outcome: MatchOutcome): string {
  if (outcome === "1-0") return "White won";
  if (outcome === "0-1") return "Black won";
  return "Draw";
}

export function displayOutcome(outcome: MatchOutcome): string {
  return outcome === "1/2-1/2" ? "½–½" : outcome.replace("-", "–");
}

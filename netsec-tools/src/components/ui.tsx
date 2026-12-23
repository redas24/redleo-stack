import type { ReactNode } from "react";
import { CopyButton } from "./CopyButton";

export const inputClass =
  "w-full rounded-md border border-ink-700 bg-ink-900 px-3 py-2 font-mono text-sm text-term-300 placeholder:text-ink-600 focus:border-term-500 focus:outline-none focus:ring-2 focus:ring-term-500/30";
export const selectClass =
  "w-full rounded-md border border-ink-700 bg-ink-900 px-3 py-2 text-sm text-ink-200 focus:border-term-500 focus:outline-none focus:ring-2 focus:ring-term-500/30";
export const buttonClass =
  "rounded-md border border-ink-700 px-3 py-1.5 text-sm font-medium text-ink-200 transition hover:border-term-500 hover:text-term-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-term-500 disabled:opacity-50";
export const labelClass = "mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-400";
export const helpClass = "text-sm text-ink-400";

export function Card({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-ink-800 bg-ink-900/60 p-5 shadow-lg shadow-black/20">
      <h2 className="text-lg font-semibold text-ink-100">{title}</h2>
      {description && <p className={`${helpClass} mt-1`}>{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <dt className="text-sm text-ink-400 sm:shrink-0">{label}</dt>
      <dd className="flex min-w-0 items-center gap-2">
        <code className="break-all rounded bg-ink-950 px-2 py-1 font-mono text-sm text-term-300">{value}</code>
        <CopyButton value={value} />
      </dd>
    </div>
  );
}

export function ErrorBox({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
      {message}
    </p>
  );
}

/** Runs a calculation and returns either its result or the error message, never throws. */
export function safe<T>(fn: () => T): { data: T | null; error: string | null } {
  try {
    return { data: fn(), error: null };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : "Something went wrong." };
  }
}

export function Segmented<T extends string>(props: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={props.label}>
      {props.options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={props.value === o.id}
          onClick={() => props.onChange(o.id)}
          className={`${buttonClass} ${props.value === o.id ? "border-term-500 bg-term-500/10 text-term-300" : ""}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

"use client";
import { useActionState } from "react";
import { cn } from "@/lib/utils";

type R = { error: string; ok?: string };

/** Wraps a server action returning {error, ok} and shows inline feedback. */
export function ActionForm({ action, children, className, submitLabel = "Save", submitClass }: {
  action: (s: R, fd: FormData) => Promise<R>; children: React.ReactNode; className?: string; submitLabel?: string; submitClass?: string;
}) {
  const [state, run, pending] = useActionState(action, { error: "" });
  return (
    <form action={run} className={className}>
      {children}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button disabled={pending} className={cn("inline-flex items-center justify-center rounded-md bg-deep px-4 py-2 text-sm font-medium text-ivory transition hover:bg-aqua-teal disabled:opacity-50", submitClass)}>{pending ? "Saving…" : submitLabel}</button>
        {state.error && <span role="alert" className="text-sm text-danger">{state.error}</span>}
        {state.ok && !pending && <span role="status" className="text-sm text-success">✓ {state.ok}</span>}
      </div>
    </form>
  );
}

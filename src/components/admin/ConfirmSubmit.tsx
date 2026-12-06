"use client";
import { useFormStatus } from "react-dom";

export function ConfirmSubmit({ children, message, className }: { children: React.ReactNode; message: string; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>{pending ? "Working…" : children}</button>;
}

export function SubmitButton({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending}>{pending ? "Saving…" : children}</button>;
}

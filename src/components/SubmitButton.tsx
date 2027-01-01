"use client";
import { useFormStatus } from "react-dom";
export function SubmitButton({ children, className = "btn btn-primary", confirm, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { confirm?: string }) {
  const { pending } = useFormStatus();
  return <button {...rest} className={className} disabled={pending} onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>{pending ? "Please wait…" : children}</button>;
}

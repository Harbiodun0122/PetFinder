"use client";
import { useActionState } from "react";
import { sendMessage } from "@/actions/contact";
import type { FormState } from "@/actions/checkout";
import { Field } from "./Field";
import { keepForm } from "./useKeepForm";

export function ContactForm({ petName, initialBody }: { petName: string; initialBody: string }) {
  const [s, action, pending] = useActionState<FormState, FormData>(sendMessage, {});
  if (s.ok) return <div className="card p-8" role="status"><h2 className="text-2xl font-bold text-pine">Message sent</h2><p className="mt-2 text-muted">We'll reply by email or phone during opening hours.</p></div>;
  const e = s.errors ?? {}, v = s.values ?? {};
  return (
    <form action={action} onSubmit={keepForm(action)} noValidate className="card space-y-4 p-6 sm:p-8">
      {s.message && <p role="alert" className="notice">{s.message}</p>}
      <input type="hidden" name="petName" value={petName} />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <Field label="Your name" name="name" autoComplete="name" defaultValue={v.name} error={e.name} />
      <Field label="Email address" name="email" type="email" autoComplete="email" defaultValue={v.email} error={e.email} />
      <Field label="Phone number" name="phone" type="tel" optional autoComplete="tel" defaultValue={v.phone} />
      <Field as="textarea" label="Message" name="body" rows={5} defaultValue={v.body ?? initialBody} error={e.body} />
      <button className="btn btn-primary" disabled={pending}>{pending ? "Sending…" : "Send message"}</button>
    </form>
  );
}

"use client";
import Link from "next/link";
import { useActionState } from "react";
import { chooseNewPassword, requestReset } from "@/actions/account";
import type { FormState } from "@/actions/checkout";
import { Field } from "./Field";
import { keepForm } from "./useKeepForm";

export function ForgotForm() {
  const [s, action, pending] = useActionState<FormState, FormData>(requestReset, {});
  if (s.ok) return <p role="status" className="card mt-6 p-6">If that email has an account, we've sent a reset link. It works for 30 minutes. Check your spam folder too.</p>;
  return (
    <form action={action} onSubmit={keepForm(action)} noValidate className="card mt-6 space-y-4 p-6">
      {s.message && <p role="alert" className="notice">{s.message}</p>}
      <Field label="Email address" name="email" type="email" autoComplete="email" error={s.errors?.email} />
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Sending…" : "Send reset link"}</button>
    </form>
  );
}

export function NewPasswordForm({ token }: { token: string }) {
  const [s, action, pending] = useActionState<FormState, FormData>(chooseNewPassword, {});
  return (
    <form action={action} onSubmit={keepForm(action)} noValidate className="card mt-6 space-y-4 p-6">
      {s.message && <p role="alert" className="notice">{s.message} <Link href="/forgot-password" className="underline">Get a new link</Link></p>}
      <input type="hidden" name="token" value={token} />
      <Field label="New password" name="password" type="password" autoComplete="new-password" error={s.errors?.password} />
      <Field label="Type it again" name="confirm" type="password" autoComplete="new-password" error={s.errors?.confirm} />
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Saving…" : "Save new password"}</button>
    </form>
  );
}

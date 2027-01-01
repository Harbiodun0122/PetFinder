"use client";
import { useActionState } from "react";
import { login } from "@/actions/admin";
import type { FormState } from "@/actions/checkout";
import { Field } from "./Field";

export function LoginForm() {
  const [s, action, pending] = useActionState<FormState, FormData>(login, {});
  return (
    <form action={action} className="card mt-6 space-y-4 p-6">
      {s.message && <p role="alert" className="notice">{s.message}</p>}
      <Field label="Email" name="email" type="email" autoComplete="username" required defaultValue={s.values?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

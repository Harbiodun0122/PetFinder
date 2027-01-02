"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signInCustomer, signUp } from "@/actions/account";
import type { FormState } from "@/actions/checkout";
import { Field } from "./Field";
import { keepForm } from "./useKeepForm";

export function AccountForm({ mode, next, add }: { mode: "signin" | "signup"; next: string; add: string }) {
  const creating = mode === "signup";
  const [s, action, pending] = useActionState<FormState, FormData>(creating ? signUp : signInCustomer, {});
  const e = s.errors ?? {};
  const other = `${creating ? "/login" : "/signup"}?${new URLSearchParams({ next, ...(add ? { add } : {}) })}`;
  return (
    <div className="mx-auto max-w-md px-5 py-14">
      <h1 className="h2">{creating ? "Create your account" : "Sign in"}</h1>
      <p className="mt-2 text-muted">{creating ? "You need an account to add pets to your cart." : "Welcome back."}</p>
      <form action={action} onSubmit={keepForm(action)} noValidate className="card mt-6 space-y-4 p-6">
        {s.message && <p role="alert" className="notice">{s.message}</p>}
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="add" value={add} />
        {creating && <Field label="Full name" name="fullName" autoComplete="name" error={e.fullName} />}
        <Field label="Email address" name="email" type="email" autoComplete="email" error={e.email} />
        <Field label="Password" name="password" type="password" autoComplete={creating ? "new-password" : "current-password"} error={e.password} />
        {!creating && <p className="text-right text-sm"><Link href="/forgot-password" className="font-semibold text-forest underline">Forgot password?</Link></p>}
        <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Please wait…" : creating ? "Create account" : "Sign in"}</button>
        <p className="text-center text-sm">{creating ? "Already have an account? " : "New here? "}<Link href={other} className="font-semibold text-forest underline">{creating ? "Sign in" : "Create an account"}</Link></p>
      </form>
    </div>
  );
}

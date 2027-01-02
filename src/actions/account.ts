"use server";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { accountsConfigured, authenticate, endSession, register, resetPassword, resetToken } from "@/lib/account";
import { addPetToCart } from "@/lib/add-to-cart";
import { getConfig } from "@/lib/config";
import { db } from "@/lib/db";
import { resetEmailAvailable, sendPasswordReset } from "@/lib/email";
import { allow } from "@/lib/ratelimit";
import { safeNext } from "@/lib/safe-next";
import type { FormState } from "./checkout";

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));
const signUpSchema = z.object({
  fullName: z.string().trim().min(3, "Enter your full name.").max(120),
  email,
  password: z.string().min(8, "Use at least 8 characters.").max(200, "That password is too long."),
});
const signInSchema = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) });

const errorsOf = (e: z.ZodError) => Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));

/** Finish what they were doing: add the pet they chose, then go back. */
async function finish(accountId: string, form: FormData): Promise<never> {
  const pet = String(form.get("add") ?? "");
  if (pet) await addPetToCart(accountId, pet);
  redirect(safeNext(form.get("next")));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const values = { fullName: String(form.get("fullName") ?? ""), email: String(form.get("email") ?? "") };
  if (!accountsConfigured()) return { values, message: "Accounts aren't set up. The store owner needs to set ADMIN_SESSION_SECRET." };
  const parsed = signUpSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { values, errors: errorsOf(parsed.error) };
  if (!(await allow("signup", 5, 15))) return { values, message: "Too many attempts. Wait a few minutes." };
  const account = await register(parsed.data.fullName, parsed.data.email, parsed.data.password);
  if (!account) return { values, errors: { email: "This email already has an account. Sign in instead." } };
  return finish(account.id, form);
}

export async function signInCustomer(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: String(form.get("email") ?? "") };
  if (!accountsConfigured()) return { values, message: "Accounts aren't set up. The store owner needs to set ADMIN_SESSION_SECRET." };
  const parsed = signInSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { values, errors: errorsOf(parsed.error) };
  if (!(await allow("signin", 8, 15))) return { values, message: "Too many attempts. Wait 15 minutes." };
  const account = await authenticate(parsed.data.email, parsed.data.password);
  if (!account) return { values, message: "That email and password don't match." };
  return finish(account.id, form);
}

export async function signOutCustomer() {
  await endSession();
  redirect("/");
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const values = { email: String(form.get("email") ?? "") };
  if (!accountsConfigured() || !resetEmailAvailable()) return { values, message: "Password reset emails aren't set up yet. Please contact us." };
  const parsed = z.object({ email }).safeParse(values);
  if (!parsed.success) return { values, errors: errorsOf(parsed.error) };
  if (!(await allow("reset", 3, 15))) return { values, message: "Too many requests. Wait 15 minutes." };
  // Same answer, sent just as fast, whether or not the account exists.
  after(async () => {
    const account = await db().getAccount({ email: parsed.data.email });
    // The link uses SITE_URL, never a header the requester controls.
    if (account) await sendPasswordReset(account.email, `${getConfig().siteUrl}/reset-password?token=${resetToken(account)}`);
  });
  return { ok: true };
}

export async function chooseNewPassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  const parsed = signUpSchema.shape.password.safeParse(password);
  if (!parsed.success) return { errors: { password: parsed.error.issues[0].message } };
  if (password !== String(form.get("confirm") ?? "")) return { errors: { confirm: "The passwords don't match." } };
  if (!(await allow("newpassword", 8, 15))) return { message: "Too many attempts. Wait 15 minutes." };
  if (!(await resetPassword(String(form.get("token") ?? ""), password))) return { message: "This link has expired or was already used. Request a new one." };
  redirect("/shop");
}

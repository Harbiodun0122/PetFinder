import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { adminConfigured, isAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default async function Login() {
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="mx-auto max-w-sm px-5 py-20">
      <h1 className="h2">Store admin</h1>
      {adminConfigured() ? <LoginForm /> : <p className="notice mt-6">Admin sign-in isn't set up. Run <code>npm run setup</code>, or set ADMIN_EMAIL, ADMIN_PASSWORD (10+ characters) and ADMIN_SESSION_SECRET (32+ characters), then restart.</p>}
    </div>
  );
}

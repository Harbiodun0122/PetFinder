import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "pf_admin";
const HOURS = 8;

const settings = () => {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password, ADMIN_SESSION_SECRET: secret } = process.env;
  return email && password && password.length >= 10 && secret && secret.length >= 32 ? { email: email.toLowerCase(), password, secret } : null;
};
export const adminConfigured = () => settings() !== null;

const digest = (s: string) => createHash("sha256").update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
// Changing the password signs everyone out.
const sign = (expires: string, s: NonNullable<ReturnType<typeof settings>>) =>
  createHmac("sha256", s.secret).update(`${expires}.${s.email}.${s.password}`).digest("base64url");

export async function signIn(email: string, password: string) {
  const s = settings();
  if (!s || !same(email.trim().toLowerCase(), s.email) || !same(password, s.password)) return false;
  const expires = String(Date.now() + HOURS * 36e5);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires, s)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.SITE_URL?.startsWith("http://"), path: "/", maxAge: HOURS * 3600,
  });
  return true;
}
export async function signOut() { (await cookies()).delete(COOKIE); }

export async function isAdmin() {
  const s = settings();
  const [expires, mac] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return !!(s && expires && mac && Number(expires) > Date.now() && same(mac, sign(expires, s)));
}
/** Call at the top of every admin page and action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

import "server-only";
import { createHmac, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "./db";
import type { Account } from "./types";

const COOKIE = "pf_user";
const DAYS = 30;

const secret = () => {
  const s = process.env.ADMIN_SESSION_SECRET;
  return s && s.length >= 32 ? s : null;
};
export const accountsConfigured = () => secret() !== null;

const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) => scrypt(password, salt, 64, (e, key) => (e ? reject(e) : resolve(key))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(password, salt)).toString("hex")}`;
}
export async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(await derive(password, salt), Buffer.from(hash, "hex"));
}

// The "customer" prefix keeps these apart from admin sessions; the hash ends them if the password changes.
const sign = (a: Account, expires: string) =>
  createHmac("sha256", secret()!).update(`customer.${a.id}.${expires}.${a.passwordHash}`).digest("base64url");

async function startSession(a: Account) {
  const expires = String(Date.now() + DAYS * 864e5);
  (await cookies()).set(COOKIE, `${a.id}.${expires}.${sign(a, expires)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.SITE_URL?.startsWith("http://"), path: "/", maxAge: DAYS * 86400,
  });
}

export const currentAccount = cache(async (): Promise<Account | null> => {
  const [id, expires, mac] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!secret() || !id || !expires || !mac || !(Number(expires) > Date.now())) return null;
  const account = await db().getAccount({ id });
  if (!account) return null;
  const a = Buffer.from(mac), b = Buffer.from(sign(account, expires));
  return a.length === b.length && timingSafeEqual(a, b) ? account : null;
});

/** Returns null if the email is already registered. */
export async function register(fullName: string, email: string, password: string) {
  const account: Account = { id: randomUUID(), email, fullName, passwordHash: await hashPassword(password), createdAt: new Date().toISOString() };
  try { await db().createAccount(account); }
  catch (e) { if (e instanceof Error && e.message === "EMAIL_TAKEN") return null; throw e; }
  await startSession(account);
  return account;
}

export async function authenticate(email: string, password: string) {
  const account = await db().getAccount({ email });
  // Hash even when there's no account, so timing doesn't reveal which emails exist.
  const ok = await checkPassword(password, account?.passwordHash ?? `x:${"0".repeat(128)}`);
  if (!account || !ok) return null;
  await startSession(account);
  return account;
}
export async function endSession() { (await cookies()).delete(COOKIE); }

const RESET_MINUTES = 30;
const signReset = (a: Account, expires: string) =>
  createHmac("sha256", secret()!).update(`reset.${a.id}.${expires}.${a.passwordHash}`).digest("base64url");

/** Nothing is stored: the link stops working once the password (and so its hash) changes. */
export function resetToken(a: Account, now = Date.now()) {
  const expires = String(now + RESET_MINUTES * 60_000);
  return `${a.id}.${expires}.${signReset(a, expires)}`;
}
export async function accountForReset(token: string): Promise<Account | null> {
  const [id, expires, mac] = token.split(".");
  if (!secret() || !id || !expires || !mac || !(Number(expires) > Date.now())) return null;
  const account = await db().getAccount({ id });
  if (!account) return null;
  const a = Buffer.from(mac), b = Buffer.from(signReset(account, expires));
  return a.length === b.length && timingSafeEqual(a, b) ? account : null;
}
/** Also signs out every other device, and signs this one in. */
export async function resetPassword(token: string, password: string) {
  const account = await accountForReset(token);
  if (!account) return false;
  const passwordHash = await hashPassword(password);
  await db().setPassword(account.id, passwordHash);
  await startSession({ ...account, passwordHash });
  return true;
}

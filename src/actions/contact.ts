"use server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { allow } from "@/lib/ratelimit";
import type { FormState } from "./checkout";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(100),
  email: z.string().trim().pipe(z.email("Enter a valid email address.")),
  phone: z.string().trim().max(30).default(""),
  body: z.string().trim().min(10, "Write at least a sentence (10 characters).").max(2000),
  petName: z.string().max(100).default(""),
});

export async function sendMessage(_: FormState, form: FormData): Promise<FormState> {
  const values = Object.fromEntries([...form].filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, String(v)]));
  if (values.website) return { ok: true }; // honeypot
  const parsed = schema.safeParse(values);
  if (!parsed.success) return { values, errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  if (!(await allow("contact", 5, 10))) return { values, message: "Too many messages. Wait a few minutes." };
  try {
    await db().addMessage({ id: randomUUID(), ...parsed.data, createdAt: new Date().toISOString(), adminSeen: false });
  } catch (e) {
    console.error(e);
    return { values, message: "Your message didn't send. Try again, or call us." };
  }
  return { ok: true };
}

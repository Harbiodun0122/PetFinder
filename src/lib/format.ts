import type { Availability, Fulfilment, Gender, PaymentStatus } from "./types";

export function money(minor: number, currency = "NGN", locale = "en-NG") {
  return new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(minor / 100);
}
export function ageInMonths(birthDate: string, now = new Date()) {
  const b = new Date(birthDate);
  let m = (now.getUTCFullYear() - b.getUTCFullYear()) * 12 + now.getUTCMonth() - b.getUTCMonth();
  if (now.getUTCDate() < b.getUTCDate()) m--;
  return Math.max(0, m);
}
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
export function ageLabel(birthDate: string, now = new Date()) {
  const months = ageInMonths(birthDate, now);
  if (months < 1) return plural(Math.max(0, Math.floor((now.getTime() - new Date(birthDate).getTime()) / 6048e5)), "week");
  if (months < 24) return plural(months, "month");
  return plural(Math.floor(months / 12), "year");
}
export const genderLabel: Record<Gender, string> = { male: "Male", female: "Female", unknown: "Not sexed" };
export const availabilityLabel: Record<Availability, string> = { available: "Available", reserved: "On hold", sold: "Sold" };
export const paymentLabel: Record<PaymentStatus, string> = { unpaid: "Not paid", paid: "Paid", failed: "Payment failed", cancelled: "Payment cancelled", review: "Paid, needs review" };
export const fulfilmentLabel: Record<Fulfilment, string> = { awaiting_payment: "Awaiting payment", processing: "Processing", ready: "Ready", out_for_delivery: "Out for delivery", completed: "Completed", cancelled: "Cancelled" };
export const formatDate = (iso: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date(iso));
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";

import type { Availability, Pet } from "./types";

export function availabilityOf(p: Pick<Pet, "status" | "reservedUntil">, now = new Date()): Availability {
  if (p.status === "sold") return "sold";
  if (p.reservedUntil && new Date(p.reservedUntil) > now) return "reserved";
  return "available";
}

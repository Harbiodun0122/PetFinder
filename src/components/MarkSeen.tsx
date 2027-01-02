"use client";
import { useEffect } from "react";
import { markMessagesSeen, markOrderSeen } from "@/actions/admin";
import { SEEN_EVENT } from "./AdminNav";

/** Clears the badge once the admin has the item on screen. */
export function MarkSeen({ orderId, messageIds }: { orderId?: string; messageIds?: string[] }) {
  const ids = messageIds?.join() ?? "";
  useEffect(() => {
    if (!orderId && !ids) return;
    // A background tab hasn't been read, so wait until it's on screen.
    async function mark() {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", mark);
      await (orderId ? markOrderSeen(orderId) : markMessagesSeen(ids.split(",")));
      window.dispatchEvent(new Event(SEEN_EVENT));
    }
    document.addEventListener("visibilitychange", mark);
    mark();
    return () => document.removeEventListener("visibilitychange", mark);
  }, [orderId, ids]);
  return null;
}

import "server-only";
import { createLocalStore } from "./local";
import type { Store } from "./store";
import { createSupabaseStore } from "./supabase";

let store: Store | undefined;

export function db(): Store {
  if (!store) {
    const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
    if (!url !== !key) throw new Error("Set both SUPABASE_URL and SUPABASE_SECRET_KEY, or neither.");
    store = url && key ? createSupabaseStore(url, key) : createLocalStore();
  }
  return store;
}

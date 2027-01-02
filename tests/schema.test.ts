// Runs the Supabase SQL on an in-process Postgres.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

test("schema, seed and stock functions", async () => {
  const pg = new PGlite();
  await pg.exec(readFileSync("supabase/schema.sql", "utf8"));
  await pg.exec(readFileSync("supabase/seed.sql", "utf8"));
  const order = (id: string) => JSON.stringify({
    id, reference: `PF-${id}`, access_token: "t", customer: { fullName: "Ada", email: "Ada@x.co", phone: "0803", address: "", city: "", state: "" },
    instructions: "", method: "collection", items: [{ petId: "pet-bella" }], subtotal: 1, delivery_fee: 0, total: 1, currency: "NGN",
    payment_status: "unpaid", fulfilment: "awaiting_payment", provider: null, attempts: [], paid_reference: null, amount_paid: 0, paid_at: null, history: [], created_at: new Date().toISOString(), admin_seen: false,
  });
  const until = new Date(Date.now() + 60000).toISOString();
  const value = async <T>(sql: string, args: unknown[] = []) => Object.values((await pg.query<Record<string, T>>(sql, args)).rows[0])[0];

  assert.deepEqual(await value("select create_order($1::jsonb, $2)", [order("a"), until]), []);
  assert.deepEqual(await value("select create_order($1::jsonb, $2)", [order("b"), until]), ["pet-bella"]);
  assert.equal(await value("select count(*)::int from orders"), 1);
  assert.deepEqual(await value("select hold_for_order('a', $1)", [until]), []);
  assert.equal(await value("select record_payment('a', 'ref1', 1)"), true);
  assert.equal(await value("select record_payment('a', 'ref1', 1)"), false);
  assert.equal(await value("select status from pets where id = 'pet-bella'"), "sold");
  assert.equal(await value("select payment_status from orders where id = 'a'"), "paid");
  await value("select record_payment('a', 'ref2', 1)");
  assert.equal(await value("select payment_status from orders where id = 'a'"), "review");
  assert.equal(await value("select jsonb_array_length(history) from orders where id = 'a'"), 2);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { safeNext } from "../src/lib/safe-next";

test("redirects stay on this site", () => {
  assert.equal(safeNext("/pets/bella?x=1"), "/pets/bella?x=1");
  for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", null]) assert.equal(safeNext(bad), "/shop");
});

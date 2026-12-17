import { test } from "node:test";
import assert from "node:assert/strict";
import { idlePlan, STINT_MS } from "../mods/phantom-office/lib/idle.js";

test("an idler never holds the same spot two stints running", () => {
  const fixture = { addresses: Array.from({ length: 30 }, (_, k) => `t${k}`), stints: 40 };
  for (const address of fixture.addresses) {
    const idle = [{ address, since: 0 }];
    let before = idlePlan(idle, 5)[address];
    for (let s = 1; s < fixture.stints; s++) {
      const now = idlePlan(idle, s * STINT_MS + 5)[address];
      assert.notEqual(now, before, `${address} stays at ${now} in stints ${s - 1} and ${s}`);
      before = now;
    }
  }
});

test("an idler moves on within two minutes", () => {
  const fixture = { atMost: 2 * 60 * 1000 };
  assert.ok(STINT_MS <= fixture.atMost, `a stint lasts ${STINT_MS} ms`);
});

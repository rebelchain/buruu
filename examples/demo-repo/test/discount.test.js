import test from "node:test";
import assert from "node:assert/strict";
import { applyBulkDiscount } from "../src/discount.js";

test("applies flat 10% bulk discount for orders of 120 units without going negative", () => {
  const discounted = applyBulkDiscount(1000, 120);
  assert.equal(discounted, 900);
});

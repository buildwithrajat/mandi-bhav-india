import test from "node:test";
import assert from "node:assert/strict";
import { csv } from "../src/lib/csv.js";
import { groupPrices, selectPrices } from "../src/lib/prices.js";
import { money } from "../src/lib/format.js";

const tomato = {
  commodity: "Tomato",
  date: "2026-12-31",
  market: "A",
  modal_price: 2350,
};
const rows = [
  tomato,
  { ...tomato, market: "B", modal_price: 3000 },
  { ...tomato, date: "2026-12-30", modal_price: 1200 },
];
test("gallery ranges use the latest reporting date and keep detail records", () => {
  const [group] = groupPrices(rows);
  assert.deepEqual([group.low, group.high, group.markets], [2350, 3000, 2]);
  assert.equal(group.records.length, 3);
  assert.equal(money(group.low, "kg"), "₹23.5");
});
test("combines market and case insensitive search before sorting", () => {
  assert.deepEqual(
    selectPrices(rows, { market: "A", search: "TOM", sort: "asc" }),
    [rows[2], tomato],
  );
});
test("escapes formulas and quotes in exported text", () => {
  assert.ok(csv([{ ...tomato, market: '=A"1' }]).includes('\'=A""1'));
});

/**
 * Calculates unit price in cents after applying a flat 10% bulk discount
 * when quantity is 10 or more.
 *
 * INTENTIONAL BUG: uses `quantity` instead of `10` as the discount percentage,
 * causing prices to drop to zero or negative for large orders (e.g. qty = 120).
 */
export function applyBulkDiscount(unitPriceCents, quantity) {
  if (unitPriceCents < 0 || quantity < 0) {
    throw new RangeError("Price and quantity must be non-negative");
  }
  if (quantity >= 10) {
    // BUG: should be 10 (flat 10% bulk discount), not `quantity`
    const discountPct = quantity;
    return Math.round(unitPriceCents * (1 - discountPct / 100));
  }
  return unitPriceCents;
}

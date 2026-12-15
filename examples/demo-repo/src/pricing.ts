/**
 * Checkout pricing helper with 1 intentional deterministic bug:
 * discounts above 100% are not clamped, producing a negative invoice total.
 */
export function calculateTotal(subtotal: number, discountPct: number): number {
  if (subtotal < 0) {
    throw new Error("Subtotal must be non-negative");
  }
  if (discountPct < 0) {
    throw new Error("Discount percentage must be non-negative");
  }

  // INTENTIONAL BUG: missing clamp when discountPct > 100
  const discounted = subtotal - (subtotal * discountPct) / 100;
  return Number(discounted.toFixed(2));
}

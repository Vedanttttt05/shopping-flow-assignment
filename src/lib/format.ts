// Created once and reused: building an Intl formatter on every call is wasteful.
// The en-IN locale gives Indian digit grouping, e.g. ₹1,23,456.
const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0, // all amounts are whole rupees, so no ".00"
  maximumFractionDigits: 0,
})

// 1299 -> "₹1,299", 12499 -> "₹12,499"
export function formatINR(amount: number): string {
  return inrFormatter.format(amount)
}

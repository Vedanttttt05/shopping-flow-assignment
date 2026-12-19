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

// Dates are shown in India time, so a coupon ending at 11:59 pm IST
// shows that day even on a computer set to another time zone
const shortDateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Kolkata',
})

// "2026-12-12T23:59:59+05:30" -> "12 Dec"
export function formatShortDate(isoDate: string): string {
  return shortDateFormatter.format(new Date(isoDate))
}

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
})

// With the year, for dates that may not be this year: "2027-12-31T23:59:59+05:30" -> "31 Dec 2027"
export function formatDate(isoDate: string): string {
  return dateFormatter.format(new Date(isoDate))
}

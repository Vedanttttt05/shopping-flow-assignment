import { coupons } from '../data'
import type { Coupon } from '../data/types'
import { formatINR, formatShortDate } from './format'
import { getCouponDiscount } from './pricing'

// Either the coupon can be used, or there is a reason it can't
export type CouponCheck = { valid: true; reason: null } | { valid: false; reason: string }

// `now` is passed in (not read inside) so tests can pick the date
export function checkCoupon(coupon: Coupon, subtotal: number, now: Date): CouponCheck {
  // Expiry comes first: adding items can't fix an expired coupon
  if (now.getTime() > new Date(coupon.expiry).getTime()) {
    return { valid: false, reason: `Expired on ${formatShortDate(coupon.expiry)}` }
  }
  if (subtotal < coupon.minOrder) {
    return { valid: false, reason: `Add ${formatINR(coupon.minOrder - subtotal)} more to unlock` }
  }
  return { valid: true, reason: null }
}

// Either a usable coupon, or a message to show under the input
export type CodeLookup = { coupon: Coupon; error: null } | { coupon: null; error: string }

// For a code typed by hand: ignores spaces around it and letter case
export function findCouponByCode(code: string, subtotal: number, now: Date): CodeLookup {
  const cleaned = code.trim().toUpperCase()
  if (cleaned === '') {
    return { coupon: null, error: 'Enter a coupon code' }
  }

  // Codes in coupons.json are upper case (the data tests check this)
  const coupon = coupons.find((c) => c.code === cleaned)
  if (!coupon) {
    return { coupon: null, error: "This code doesn't exist" }
  }

  const check = checkCoupon(coupon, subtotal, now)
  if (!check.valid) {
    return { coupon: null, error: check.reason }
  }
  return { coupon, error: null }
}

export type AvailableCoupon = { coupon: Coupon; discount: number } // what it would take off this bag
export type UnavailableCoupon = { coupon: Coupon; reason: string } // e.g. "Add ₹240 more to unlock"

// Sorts every coupon into the two lists on the coupons screen, for a bag with this subtotal.
// Both lists keep the order of the coupons passed in.
export function splitCoupons(
  list: Coupon[],
  subtotal: number,
  now: Date,
): { available: AvailableCoupon[]; unavailable: UnavailableCoupon[] } {
  const available: AvailableCoupon[] = []
  const unavailable: UnavailableCoupon[] = []
  for (const coupon of list) {
    const check = checkCoupon(coupon, subtotal, now)
    if (check.valid) {
      available.push({ coupon, discount: getCouponDiscount(coupon, subtotal) })
    } else {
      unavailable.push({ coupon, reason: check.reason })
    }
  }
  return { available, unavailable }
}

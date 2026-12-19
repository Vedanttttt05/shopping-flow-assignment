import type { Coupon } from '../data/types'

export const FREE_DELIVERY_THRESHOLD = 999
export const DELIVERY_FEE = 49

// What pricing needs from each bag line. The store looks up price and mrp
// in the catalogue, so this file never has to know about products.
export type PricedItem = {
  price: number
  mrp: number
  qty: number
}

export type Totals = {
  totalMrp: number // sum of mrp × qty
  discount: number // product discount: totalMrp − subtotal
  subtotal: number // sum of price × qty
  couponDiscount: number
  deliveryFee: number
  payable: number // what the shopper pays
  amountForFreeDelivery: number // how much more to add for free delivery, or 0
}

// Discount off the MRP as a whole percentage, rounded down so it never claims
// more than the real saving: 4,999 on an MRP of 6,999 is 28.6% off -> 28.
// Multiplying before dividing keeps the maths exact (29/100*100 is 28.999… in JS).
export function getDiscountPercent(price: number, mrp: number): number {
  if (price >= mrp) return 0
  return Math.floor(((mrp - price) * 100) / mrp)
}

// How much a coupon takes off a subtotal, in whole rupees.
// Only does the maths: whether the coupon may be used is checkCoupon's job (coupons.ts).
export function getCouponDiscount(coupon: Coupon, subtotal: number): number {
  let amount = coupon.type === 'flat' ? coupon.value : (subtotal * coupon.value) / 100
  if (coupon.maxDiscount !== undefined) {
    amount = Math.min(amount, coupon.maxDiscount) // percent coupons stop at their cap
  }
  amount = Math.min(amount, subtotal) // never take off more than the subtotal
  return Math.floor(amount) // round down to whole rupees, e.g. 224.85 -> 224
}

export function getTotals(items: PricedItem[], coupon: Coupon | null): Totals {
  const totalMrp = sum(items.map((item) => item.mrp * item.qty))
  const subtotal = sum(items.map((item) => item.price * item.qty))
  const couponDiscount = coupon ? getCouponDiscount(coupon, subtotal) : 0
  const afterCoupon = subtotal - couponDiscount

  // Delivery is judged on the amount after the coupon. An empty bag has nothing to deliver.
  const needsDeliveryFee = items.length > 0 && afterCoupon < FREE_DELIVERY_THRESHOLD
  const deliveryFee = needsDeliveryFee ? DELIVERY_FEE : 0

  return {
    totalMrp,
    discount: totalMrp - subtotal,
    subtotal,
    couponDiscount,
    deliveryFee,
    payable: afterCoupon + deliveryFee,
    amountForFreeDelivery: needsDeliveryFee ? FREE_DELIVERY_THRESHOLD - afterCoupon : 0,
  }
}

function sum(numbers: number[]): number {
  return numbers.reduce((total, n) => total + n, 0)
}

import { describe, expect, it } from 'vitest'
import type { Coupon } from '../data/types'
import { getDiscountPercent, getTotals } from './pricing'

// Builds a test coupon: only the fields a test cares about need to be given
function makeCoupon(fields: Partial<Coupon>): Coupon {
  return {
    code: 'TEST',
    title: 'Test',
    description: 'Test coupon',
    type: 'flat',
    value: 0,
    minOrder: 0,
    expiry: '2099-12-31T23:59:59+05:30',
    ...fields,
  }
}

const flat200 = makeCoupon({ type: 'flat', value: 200 })
const percent15Cap300 = makeCoupon({ type: 'percent', value: 15, maxDiscount: 300 })

describe('getDiscountPercent', () => {
  it('rounds the percentage down', () => {
    expect(getDiscountPercent(4999, 6999)).toBe(28) // 28.6%
    expect(getDiscountPercent(11999, 14999)).toBe(20) // 20.0%
  })

  it('stays exact where floating-point maths would slip', () => {
    expect(getDiscountPercent(71, 100)).toBe(29) // 29/100*100 would give 28.999…
  })

  it('is 0 when there is no discount', () => {
    expect(getDiscountPercent(3999, 3999)).toBe(0)
  })
})

describe('getTotals', () => {
  it('returns all zeros for an empty bag, with no delivery fee', () => {
    expect(getTotals([], null)).toEqual({
      totalMrp: 0,
      discount: 0,
      subtotal: 0,
      couponDiscount: 0,
      deliveryFee: 0,
      payable: 0,
      amountForFreeDelivery: 0,
    })
  })

  it('takes nothing off an empty bag even with a coupon', () => {
    expect(getTotals([], flat200)).toMatchObject({ couponDiscount: 0, payable: 0 })
  })

  it('adds up mrp, price and the product discount across quantities', () => {
    const items = [
      { price: 4999, mrp: 6999, qty: 2 },
      { price: 199, mrp: 299, qty: 1 },
    ]
    expect(getTotals(items, null)).toMatchObject({
      totalMrp: 14297, // 6999 × 2 + 299
      subtotal: 10197, // 4999 × 2 + 199
      discount: 4100, // 14297 − 10197
      deliveryFee: 0,
      payable: 10197,
    })
  })

  describe('delivery fee', () => {
    it('charges ₹49 below ₹999 and says how much more is needed', () => {
      const totals = getTotals([{ price: 199, mrp: 299, qty: 2 }], null)
      expect(totals).toMatchObject({ subtotal: 398, deliveryFee: 49, amountForFreeDelivery: 601, payable: 447 })
    })

    it('is free when the subtotal is exactly ₹999', () => {
      const totals = getTotals([{ price: 999, mrp: 999, qty: 1 }], null)
      expect(totals).toMatchObject({ deliveryFee: 0, amountForFreeDelivery: 0, payable: 999 })
    })

    it('is charged at ₹998, one rupee short', () => {
      const totals = getTotals([{ price: 998, mrp: 998, qty: 1 }], null)
      expect(totals).toMatchObject({ deliveryFee: 49, amountForFreeDelivery: 1 })
    })

    it('is judged on the amount after the coupon', () => {
      // ₹1,100 − ₹200 coupon = ₹900, which is below ₹999
      const totals = getTotals([{ price: 1100, mrp: 1100, qty: 1 }], flat200)
      expect(totals).toMatchObject({ couponDiscount: 200, deliveryFee: 49, amountForFreeDelivery: 99, payable: 949 })
    })
  })

  describe('coupon discount', () => {
    it('takes a flat amount off the subtotal', () => {
      const totals = getTotals([{ price: 2000, mrp: 2500, qty: 1 }], flat200)
      expect(totals).toMatchObject({ couponDiscount: 200, payable: 1800 })
    })

    it('takes a percentage off when it is under the cap', () => {
      const totals = getTotals([{ price: 1000, mrp: 1000, qty: 1 }], percent15Cap300)
      expect(totals.couponDiscount).toBe(150)
    })

    it('stops a percent coupon at its cap', () => {
      // 15% of 4,999 is 749.85, but the cap is 300
      const totals = getTotals([{ price: 4999, mrp: 6999, qty: 1 }], percent15Cap300)
      expect(totals).toMatchObject({ couponDiscount: 300, payable: 4699 })
    })

    it('rounds a percent discount down to whole rupees', () => {
      // 15% of 1,499 is 224.85
      const totals = getTotals([{ price: 1499, mrp: 2299, qty: 1 }], percent15Cap300)
      expect(totals).toMatchObject({ couponDiscount: 224, payable: 1275 })
    })

    it('never takes off more than the subtotal', () => {
      const flat1000 = makeCoupon({ type: 'flat', value: 1000 })
      const totals = getTotals([{ price: 799, mrp: 999, qty: 1 }], flat1000)
      // Nothing left to pay for the item, but the ₹49 delivery fee still applies
      expect(totals).toMatchObject({ couponDiscount: 799, deliveryFee: 49, payable: 49 })
    })
  })
})

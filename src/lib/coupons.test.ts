import { describe, expect, it } from 'vitest'
import type { Coupon } from '../data/types'
import { checkCoupon, findBestCoupon, findCouponByCode, splitCoupons } from './coupons'
import { getTotals } from './pricing'

// A fixed "today" so the tests give the same result on any date
const now = new Date('2026-12-19T12:00:00+05:30')

const save200: Coupon = {
  code: 'SAVE200',
  title: '₹200 off',
  description: 'Flat ₹200 off on orders of ₹1,999 and above',
  type: 'flat',
  value: 200,
  minOrder: 1999,
  expiry: '2027-06-30T23:59:59+05:30',
}

const endedOn12Dec: Coupon = {
  code: 'FESTIVE25',
  title: '25% off',
  description: 'Up to ₹1,000 off on orders of ₹2,999 and above',
  type: 'percent',
  value: 25,
  maxDiscount: 1000,
  minOrder: 2999,
  expiry: '2026-12-12T23:59:59+05:30',
}

describe('checkCoupon', () => {
  it('accepts a coupon when the subtotal is above the minimum', () => {
    expect(checkCoupon(save200, 2500, now)).toEqual({ valid: true, reason: null })
  })

  it('accepts a subtotal exactly at the minimum', () => {
    expect(checkCoupon(save200, 1999, now).valid).toBe(true)
  })

  it('says how much more to add when below the minimum', () => {
    expect(checkCoupon(save200, 1759, now)).toEqual({ valid: false, reason: 'Add ₹240 more to unlock' })
  })

  it('rejects an expired coupon and names the day it ended', () => {
    expect(checkCoupon(endedOn12Dec, 5000, now)).toEqual({ valid: false, reason: 'Expired on 12 Dec' })
  })

  it('still accepts a coupon on the evening of its last day', () => {
    const lastEvening = new Date('2026-12-12T21:00:00+05:30')
    expect(checkCoupon(endedOn12Dec, 5000, lastEvening).valid).toBe(true)
  })

  it('reports expiry before the minimum order', () => {
    expect(checkCoupon(endedOn12Dec, 100, now).reason).toBe('Expired on 12 Dec')
  })

  it('becomes invalid when a quantity drop takes the subtotal below the minimum', () => {
    const twoPairs = getTotals([{ price: 1499, mrp: 2299, qty: 2 }], null).subtotal // 2998
    expect(checkCoupon(save200, twoPairs, now).valid).toBe(true)

    const onePair = getTotals([{ price: 1499, mrp: 2299, qty: 1 }], null).subtotal // 1499
    expect(checkCoupon(save200, onePair, now)).toEqual({ valid: false, reason: 'Add ₹500 more to unlock' })
  })
})

// These use the real coupons in coupons.json
describe('findCouponByCode', () => {
  it('asks for a code when the input is empty or only spaces', () => {
    expect(findCouponByCode('', 5000, now).error).toBe('Enter a coupon code')
    expect(findCouponByCode('   ', 5000, now).error).toBe('Enter a coupon code')
  })

  it('rejects a code that does not exist', () => {
    expect(findCouponByCode('FREESHOES', 5000, now)).toEqual({ coupon: null, error: "This code doesn't exist" })
  })

  it('finds a code typed in lower case with spaces around it', () => {
    const result = findCouponByCode('  save200 ', 2500, now)
    expect(result.error).toBeNull()
    expect(result.coupon?.code).toBe('SAVE200')
  })

  it('explains why an existing code is expired', () => {
    expect(findCouponByCode('festive25', 5000, now)).toEqual({ coupon: null, error: 'Expired on 12 Dec' })
  })

  it('explains how much more is needed for a high-minimum code', () => {
    // SNEAKERHEAD needs ₹7,999
    expect(findCouponByCode('SNEAKERHEAD', 2000, now).error).toBe('Add ₹5,999 more to unlock')
  })
})

describe('splitCoupons', () => {
  const drop15: Coupon = {
    code: 'DROP15',
    title: '15% off',
    description: 'Up to ₹300 off on orders of ₹1,499 and above',
    type: 'percent',
    value: 15,
    maxDiscount: 300,
    minOrder: 1499,
    expiry: '2027-06-30T23:59:59+05:30',
  }

  it('lists usable coupons with what each takes off this bag, biggest saving first', () => {
    const { available, unavailable } = splitCoupons([save200, drop15], 2500, now)
    expect(available).toEqual([
      { coupon: drop15, discount: 300 }, // 15% of 2,500 is 375, capped at 300
      { coupon: save200, discount: 200 },
    ])
    expect(unavailable).toEqual([])
  })

  it('keeps the original order when two coupons save the same', () => {
    // At 2,000, DROP15 gives 15% = 300 and a flat 300 coupon also gives 300
    const flat300: Coupon = { ...save200, code: 'FLAT300', value: 300 }
    const { available } = splitCoupons([flat300, drop15], 2000, now)
    expect(available.map((choice) => choice.coupon.code)).toEqual(['FLAT300', 'DROP15'])
  })

  it('gives the reason for each coupon that cannot be used', () => {
    const { available, unavailable } = splitCoupons([save200, drop15, endedOn12Dec], 1759, now)
    expect(available.map((choice) => choice.coupon.code)).toEqual(['DROP15'])
    expect(unavailable).toEqual([
      { coupon: save200, reason: 'Add ₹240 more to unlock' },
      { coupon: endedOn12Dec, reason: 'Expired on 12 Dec' },
    ])
  })

  it('puts every coupon in exactly one list', () => {
    const { available, unavailable } = splitCoupons([save200, drop15, endedOn12Dec], 2000, now)
    expect(available.length + unavailable.length).toBe(3)
  })

  it('picks the coupon that saves the most as the best offer', () => {
    // At 1,800, SAVE200 is locked; at 5,000, SAVE200 (200) loses to DROP15 (capped at 300)
    expect(findBestCoupon(splitCoupons([save200, drop15], 1800, now).available)?.code).toBe('DROP15')
    expect(findBestCoupon(splitCoupons([save200, drop15], 5000, now).available)?.code).toBe('DROP15')
  })

  it('has no best offer when nothing can be used', () => {
    expect(findBestCoupon(splitCoupons([save200, endedOn12Dec], 500, now).available)).toBeNull()
  })
})

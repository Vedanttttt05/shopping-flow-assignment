import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { selectItemCount, selectTotals, useBagStore } from './bagStore'

// Node has no working localStorage, so the store gets a simple in-memory one.
// vi.hoisted runs before the imports above, so it's in place before the store is created.
vi.hoisted(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  })
})

// Real products from products.json
const CANVAS_HI = 'kerbline-canvas-hi' // ₹1,499 (MRP ₹2,299), every size in stock
const PACER_3 = 'vantor-pacer-3' // UK 11 is out of stock
const LACES = 'soledrop-flat-laces' // ₹199 (MRP ₹299)

const bag = () => useBagStore.getState()

beforeEach(() => {
  useBagStore.setState({ items: [], appliedCouponCode: null, couponMessage: null, limitMessage: null })
  // Coupons depend on today's date, so every test runs on a fixed "today"
  vi.setSystemTime(new Date('2026-12-19T12:00:00+05:30'))
})

afterAll(() => {
  vi.useRealTimers()
})

describe('add', () => {
  it('adds a new line with quantity 1', () => {
    bag().add(CANVAS_HI, 'UK 8')
    expect(bag().items).toEqual([{ productId: CANVAS_HI, variant: 'UK 8', qty: 1 }])
  })

  it('increases the quantity when the same product and variant is added again', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().add(CANVAS_HI, 'UK 8')
    expect(bag().items).toEqual([{ productId: CANVAS_HI, variant: 'UK 8', qty: 2 }])
  })

  it('keeps a different variant of the same product as its own line', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().add(CANVAS_HI, 'UK 9')
    expect(bag().items).toHaveLength(2)
  })

  it('ignores an out-of-stock variant or an unknown product', () => {
    bag().add(PACER_3, 'UK 11')
    bag().add('no-such-shoe', 'UK 8')
    bag().add(CANVAS_HI, 'UK 15')
    expect(bag().items).toEqual([])
  })

  it('stops at the maximum quantity of 10 and says so', () => {
    for (let i = 0; i < 10; i++) bag().add(CANVAS_HI, 'UK 8')
    expect(bag().limitMessage).toBeNull() // reaching exactly 10 is fine

    bag().add(CANVAS_HI, 'UK 8')
    expect(bag().items[0].qty).toBe(10)
    expect(bag().limitMessage).toBe('Max 10 per item')
  })
})

describe('remove', () => {
  it('removes only the matching line', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().add(CANVAS_HI, 'UK 9')
    bag().remove(CANVAS_HI, 'UK 8')
    expect(bag().items).toEqual([{ productId: CANVAS_HI, variant: 'UK 9', qty: 1 }])
  })
})

describe('setQty', () => {
  it('sets the quantity of a line', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().setQty(CANVAS_HI, 'UK 8', 4)
    expect(bag().items[0].qty).toBe(4)
  })

  it('keeps the quantity between 1 and 10', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().setQty(CANVAS_HI, 'UK 8', 0)
    expect(bag().items[0].qty).toBe(1)
    bag().setQty(CANVAS_HI, 'UK 8', 25)
    expect(bag().items[0].qty).toBe(10)
  })

  it('says "Max 10 per item" when asked for more, and clears it on the next change', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().setQty(CANVAS_HI, 'UK 8', 11)
    expect(bag().limitMessage).toBe('Max 10 per item')
    bag().setQty(CANVAS_HI, 'UK 8', 4)
    expect(bag().limitMessage).toBeNull()
  })

  it('lets the UI dismiss the limit message', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().setQty(CANVAS_HI, 'UK 8', 11)
    bag().clearLimitMessage()
    expect(bag().limitMessage).toBeNull()
  })
})

describe('changeVariant', () => {
  it('moves a line to another size and keeps its place', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().add(LACES, 'Black')
    bag().changeVariant(CANVAS_HI, 'UK 8', 'UK 10')
    expect(bag().items).toEqual([
      { productId: CANVAS_HI, variant: 'UK 10', qty: 1 },
      { productId: LACES, variant: 'Black', qty: 1 },
    ])
  })

  it('merges into the line that already has that size', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().setQty(CANVAS_HI, 'UK 8', 2)
    bag().add(CANVAS_HI, 'UK 9')
    bag().changeVariant(CANVAS_HI, 'UK 8', 'UK 9')
    expect(bag().items).toEqual([{ productId: CANVAS_HI, variant: 'UK 9', qty: 3 }])
  })

  it('caps a merged quantity at 10 and says so', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().setQty(CANVAS_HI, 'UK 8', 7)
    bag().add(CANVAS_HI, 'UK 9')
    bag().setQty(CANVAS_HI, 'UK 9', 6)
    bag().changeVariant(CANVAS_HI, 'UK 8', 'UK 9')
    expect(bag().items).toEqual([{ productId: CANVAS_HI, variant: 'UK 9', qty: 10 }])
    expect(bag().limitMessage).toBe('Max 10 per item')
  })

  it('merges to exactly 10 without a message', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().setQty(CANVAS_HI, 'UK 8', 7)
    bag().add(CANVAS_HI, 'UK 9')
    bag().setQty(CANVAS_HI, 'UK 9', 3)
    bag().changeVariant(CANVAS_HI, 'UK 8', 'UK 9')
    expect(bag().items[0].qty).toBe(10)
    expect(bag().limitMessage).toBeNull()
  })

  it('ignores a change to an out-of-stock size', () => {
    bag().add(PACER_3, 'UK 8')
    bag().changeVariant(PACER_3, 'UK 8', 'UK 11')
    expect(bag().items).toEqual([{ productId: PACER_3, variant: 'UK 8', qty: 1 }])
  })
})

describe('coupons', () => {
  // Two pairs of Canvas Hi: subtotal ₹2,998
  function addTwoPairs() {
    bag().add(CANVAS_HI, 'UK 8')
    bag().setQty(CANVAS_HI, 'UK 8', 2)
  }

  it('applies a valid code typed in lower case and takes it off the total', () => {
    addTwoPairs()
    expect(bag().applyCoupon(' save200 ')).toBeNull()
    expect(bag().appliedCouponCode).toBe('SAVE200')
    expect(selectTotals(bag())).toMatchObject({ subtotal: 2998, couponDiscount: 200, payable: 2798 })
  })

  it('returns the reason and applies nothing when the coupon does not work', () => {
    addTwoPairs()
    expect(bag().applyCoupon('SNEAKERHEAD')).toBe('Add ₹5,001 more to unlock')
    expect(bag().applyCoupon('FESTIVE25')).toBe('Expired on 12 Dec')
    expect(bag().applyCoupon('NOPE')).toBe("This code doesn't exist")
    expect(bag().appliedCouponCode).toBeNull()
  })

  it('replaces the applied coupon with a new one', () => {
    addTwoPairs()
    bag().applyCoupon('SAVE200')
    bag().applyCoupon('DROP15')
    expect(bag().appliedCouponCode).toBe('DROP15')
  })

  it('removes the applied coupon', () => {
    addTwoPairs()
    bag().applyCoupon('SAVE200')
    bag().removeCoupon()
    expect(bag().appliedCouponCode).toBeNull()
    expect(selectTotals(bag()).couponDiscount).toBe(0)
  })
})

describe('auto-removing a coupon the bag no longer qualifies for', () => {
  // SAVE200 needs ₹1,999; two pairs of Canvas Hi make ₹2,998
  function bagWithSave200() {
    bag().add(CANVAS_HI, 'UK 8')
    bag().setQty(CANVAS_HI, 'UK 8', 2)
    bag().applyCoupon('SAVE200')
  }

  it('removes the coupon when a quantity drop takes the bag below the minimum', () => {
    bagWithSave200()
    bag().setQty(CANVAS_HI, 'UK 8', 1) // ₹1,499
    expect(bag().appliedCouponCode).toBeNull()
    expect(bag().couponMessage).toBe('SAVE200 was removed: add ₹500 more to unlock')
    expect(selectTotals(bag()).couponDiscount).toBe(0)
  })

  it('removes the coupon when a line is removed', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().add(CANVAS_HI, 'UK 9')
    bag().applyCoupon('SAVE200')
    bag().remove(CANVAS_HI, 'UK 9')
    expect(bag().appliedCouponCode).toBeNull()
    expect(bag().couponMessage).toBe('SAVE200 was removed: add ₹500 more to unlock')
  })

  it('drops the coupon quietly when the last line is removed', () => {
    bagWithSave200()
    bag().remove(CANVAS_HI, 'UK 8')
    expect(bag().appliedCouponCode).toBeNull()
    expect(bag().couponMessage).toBeNull()
  })

  it('keeps a coupon that still qualifies, with no message', () => {
    bagWithSave200()
    bag().add(LACES, 'Black')
    bag().changeVariant(CANVAS_HI, 'UK 8', 'UK 9')
    expect(bag().appliedCouponCode).toBe('SAVE200')
    expect(bag().couponMessage).toBeNull()
  })

  it('removes a coupon that expired after it was applied', () => {
    bagWithSave200()
    vi.setSystemTime(new Date('2027-07-01T10:00:00+05:30')) // SAVE200 ended on 30 Jun 2027
    bag().add(LACES, 'Black')
    expect(bag().appliedCouponCode).toBeNull()
    expect(bag().couponMessage).toBe('SAVE200 was removed: expired on 30 Jun')
  })

  it('recheckCoupon removes a coupon that expired while the bag sat untouched', () => {
    bagWithSave200()
    vi.setSystemTime(new Date('2027-07-01T10:00:00+05:30'))
    bag().recheckCoupon()
    expect(bag().appliedCouponCode).toBeNull()
    expect(bag().couponMessage).toBe('SAVE200 was removed: expired on 30 Jun')
  })

  it('recheckCoupon keeps a coupon that still works', () => {
    bagWithSave200()
    bag().recheckCoupon()
    expect(bag().appliedCouponCode).toBe('SAVE200')
    expect(bag().couponMessage).toBeNull()
  })

  it('removes an expired coupon from a saved bag when it loads', async () => {
    const savedBag = { items: [{ productId: CANVAS_HI, variant: 'UK 8', qty: 3 }], appliedCouponCode: 'FESTIVE25' }
    localStorage.setItem('soledrop-bag', JSON.stringify({ state: savedBag, version: 0 }))
    await useBagStore.persist.rehydrate()
    expect(bag().items).toEqual(savedBag.items)
    expect(bag().appliedCouponCode).toBeNull()
    expect(bag().couponMessage).toBe('FESTIVE25 was removed: expired on 12 Dec')
  })

  it('clears the message when dismissed or when a coupon is applied', () => {
    bagWithSave200()
    bag().setQty(CANVAS_HI, 'UK 8', 1)
    expect(bag().couponMessage).not.toBeNull()
    bag().clearCouponMessage()
    expect(bag().couponMessage).toBeNull()

    bag().setQty(CANVAS_HI, 'UK 8', 2)
    bag().applyCoupon('SAVE200')
    bag().setQty(CANVAS_HI, 'UK 8', 1)
    expect(bag().couponMessage).not.toBeNull()
    bag().applyCoupon('DROP15')
    expect(bag().couponMessage).toBeNull()
  })

  it('does not save the message to localStorage', () => {
    bagWithSave200()
    bag().setQty(CANVAS_HI, 'UK 8', 1)
    expect(bag().couponMessage).not.toBeNull()
    const saved = JSON.parse(localStorage.getItem('soledrop-bag') ?? '{}')
    expect(saved.state).not.toHaveProperty('couponMessage')
  })
})

describe('clear', () => {
  it('empties the bag and drops the coupon without a message', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().setQty(CANVAS_HI, 'UK 8', 2)
    bag().applyCoupon('SAVE200')
    bag().clear()
    expect(bag().items).toEqual([])
    expect(bag().appliedCouponCode).toBeNull()
    expect(bag().couponMessage).toBeNull()
  })
})

describe('selectors', () => {
  it('counts every piece for the header badge', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().setQty(CANVAS_HI, 'UK 8', 2)
    bag().add(LACES, 'Black')
    expect(selectItemCount(bag())).toBe(3)
  })

  it('works out totals from catalogue prices', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().setQty(CANVAS_HI, 'UK 8', 2)
    bag().add(LACES, 'Black')
    expect(selectTotals(bag())).toMatchObject({
      totalMrp: 4897, // 2299 × 2 + 299
      subtotal: 3197, // 1499 × 2 + 199
      discount: 1700,
      deliveryFee: 0,
      payable: 3197,
    })
  })
})

describe('saving to localStorage', () => {
  it('saves the items and coupon, but not the actions', () => {
    bag().add(CANVAS_HI, 'UK 8')
    const saved = JSON.parse(localStorage.getItem('soledrop-bag') ?? '{}')
    expect(saved.state).toEqual({
      items: [{ productId: CANVAS_HI, variant: 'UK 8', qty: 1 }],
      appliedCouponCode: null,
    })
  })

  it('loads a saved bag back, as after a page refresh', async () => {
    const savedBag = { items: [{ productId: LACES, variant: 'White', qty: 3 }], appliedCouponCode: null }
    localStorage.setItem('soledrop-bag', JSON.stringify({ state: savedBag, version: 0 }))
    await useBagStore.persist.rehydrate()
    expect(bag().items).toEqual(savedBag.items)
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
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
  useBagStore.setState({ items: [], appliedCouponCode: null })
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

  it('stops at the maximum quantity of 10', () => {
    for (let i = 0; i < 12; i++) bag().add(CANVAS_HI, 'UK 8')
    expect(bag().items[0].qty).toBe(10)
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
})

describe('clear', () => {
  it('empties the bag', () => {
    bag().add(CANVAS_HI, 'UK 8')
    bag().clear()
    expect(bag().items).toEqual([])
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

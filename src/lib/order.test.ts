import { describe, expect, it } from 'vitest'
import { savedAddress } from '../data/address'
import { findProduct } from '../data'
import type { Product } from '../data/types'
import { createOrder, getDeliveryWindow, makeOrderId } from './order'

const now = new Date('2026-12-19T14:05:00+05:30')

describe('makeOrderId', () => {
  it('is the shop, the date in India, then 4 digits', () => {
    expect(makeOrderId(now, () => 0.4821)).toBe('SD-261219-4821')
  })

  it('pads small random numbers to 4 digits', () => {
    expect(makeOrderId(now, () => 0.0007)).toBe('SD-261219-0007')
  })

  it('uses the date in India, even late at night UTC', () => {
    // 8 pm UTC on 19 Dec is already 1:30 am on 20 Dec in India
    expect(makeOrderId(new Date('2026-12-19T20:00:00Z'), () => 0)).toBe('SD-261220-0000')
  })

  it('looks the same with a real random number', () => {
    expect(makeOrderId(now)).toMatch(/^SD-261219-\d{4}$/)
  })
})

describe('getDeliveryWindow', () => {
  it('runs from 3 to 5 days after the order', () => {
    const { from, to } = getDeliveryWindow(now)
    expect(from.toISOString()).toBe(new Date('2026-12-22T14:05:00+05:30').toISOString())
    expect(to.toISOString()).toBe(new Date('2026-12-24T14:05:00+05:30').toISOString())
  })
})

describe('createOrder', () => {
  const canvasHi = findProduct('kerbline-canvas-hi') as Product
  const laces = findProduct('soledrop-flat-laces') as Product

  const order = createOrder({
    lines: [
      { item: { variant: 'UK 9', qty: 2 }, product: canvasHi },
      { item: { variant: 'Black', qty: 1 }, product: laces },
    ],
    amount: 3197,
    paymentLabel: 'Visa •••• 1111',
    cashOnDelivery: false,
    address: savedAddress,
    now,
    random: () => 0.1234,
  })

  it('keeps what the success screen needs', () => {
    expect(order.id).toBe('SD-261219-1234')
    expect(order.placedAt).toBe(now.toISOString())
    expect(order.amount).toBe(3197)
    expect(order.paymentLabel).toBe('Visa •••• 1111')
    expect(order.address).toBe(savedAddress)
  })

  it('lists each item with its line total and counts the pieces', () => {
    expect(order.items.map((item) => [item.name, item.variant, item.qty, item.lineTotal])).toEqual([
      ['Canvas Hi', 'UK 9', 2, 2998],
      ['Flat Laces', 'Black', 1, 199],
    ])
    expect(order.itemCount).toBe(3)
  })

  it('includes the delivery window', () => {
    expect(new Date(order.deliveryFrom).getTime() - now.getTime()).toBe(3 * 24 * 60 * 60 * 1000)
    expect(new Date(order.deliveryTo).getTime() - now.getTime()).toBe(5 * 24 * 60 * 60 * 1000)
  })
})

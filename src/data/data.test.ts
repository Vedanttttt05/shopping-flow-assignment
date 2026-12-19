import { describe, expect, it } from 'vitest'
import { coupons, products } from './index'

// The JSON files are hand-written and only cast to their types in index.ts,
// so these tests are what actually guarantee the data has the right shape.

describe('products', () => {
  it('have unique ids', () => {
    const ids = products.map((product) => product.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('have a valid Unsplash image URL', () => {
    for (const product of products) {
      const url = new URL(product.image) // throws if it isn't a URL at all
      expect(url.protocol, product.id).toBe('https:')
      expect(url.hostname, product.id).toBe('images.unsplash.com')
      expect(url.pathname, product.id).toMatch(/^\/photo-/)
    }
  })

  it('belong to a known category', () => {
    const categories = ['Running', 'Lifestyle', 'Basketball', 'Skate', 'Accessories']
    for (const product of products) {
      expect(categories, product.id).toContain(product.category)
    }
  })

  it('have whole-rupee prices with price at most the mrp', () => {
    for (const product of products) {
      expect(Number.isInteger(product.price) && product.price > 0, product.id).toBe(true)
      expect(Number.isInteger(product.mrp), product.id).toBe(true)
      expect(product.price, product.id).toBeLessThanOrEqual(product.mrp)
    }
  })

  it('have at least one variant in stock', () => {
    for (const product of products) {
      expect(product.variants.some((variant) => variant.inStock), product.id).toBe(true)
    }
  })

  // The bag identifies a line by product id + variant label, so labels must not repeat
  it('have unique variant labels', () => {
    for (const product of products) {
      const labels = product.variants.map((variant) => variant.label)
      expect(new Set(labels).size, product.id).toBe(labels.length)
    }
  })
})

describe('coupons', () => {
  it('have unique codes', () => {
    const codes = coupons.map((coupon) => coupon.code)
    expect(new Set(codes).size).toBe(codes.length)
  })

  it('have all required fields', () => {
    for (const coupon of coupons) {
      expect(coupon.code).toMatch(/^[A-Z0-9]+$/) // upper case, no spaces
      expect(coupon.title, coupon.code).toBeTruthy()
      expect(coupon.description, coupon.code).toBeTruthy()
      expect(['flat', 'percent'], coupon.code).toContain(coupon.type)
      expect(coupon.value, coupon.code).toBeGreaterThan(0)
      expect(coupon.minOrder, coupon.code).toBeGreaterThanOrEqual(0)
      expect(Number.isNaN(Date.parse(coupon.expiry)), `${coupon.code} expiry`).toBe(false)
    }
  })

  it('cap every percent coupon and keep the percentage between 1 and 100', () => {
    for (const coupon of coupons.filter((c) => c.type === 'percent')) {
      expect(coupon.maxDiscount, coupon.code).toBeGreaterThan(0)
      expect(coupon.value, coupon.code).toBeLessThanOrEqual(100)
    }
  })
})

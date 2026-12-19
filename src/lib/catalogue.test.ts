import { describe, expect, it } from 'vitest'
import type { Product } from '../data/types'
import { filterProducts, sortProducts } from './catalogue'

// Builds a test product: only the fields a test cares about need to be given
function makeProduct(fields: Partial<Product>): Product {
  return {
    id: 'test',
    brand: 'Test',
    name: 'Test',
    category: 'Running',
    image: 'https://images.unsplash.com/photo-test',
    price: 1000,
    mrp: 1000,
    variantName: 'Size',
    variants: [{ label: 'UK 8', inStock: true }],
    ...fields,
  }
}

const runner = makeProduct({ id: 'runner', category: 'Running', price: 3000, mrp: 4000 }) // 25% off
const hoop = makeProduct({
  id: 'hoop',
  category: 'Basketball',
  price: 9000,
  mrp: 9000, // no discount
  variants: [
    { label: 'UK 8', inStock: false },
    { label: 'UK 9', inStock: true },
  ],
})
const socks = makeProduct({
  id: 'socks',
  category: 'Accessories',
  price: 300,
  mrp: 600, // 50% off
  variants: [{ label: 'M', inStock: true }],
})
const all = [runner, hoop, socks]
const ids = (list: Product[]) => list.map((product) => product.id)

describe('filterProducts', () => {
  it('keeps everything when no filter is chosen', () => {
    expect(ids(filterProducts(all, { category: null, size: null }))).toEqual(['runner', 'hoop', 'socks'])
  })

  it('keeps only the chosen category', () => {
    expect(ids(filterProducts(all, { category: 'Basketball', size: null }))).toEqual(['hoop'])
  })

  it('keeps only products with the chosen size in stock', () => {
    // hoop has UK 8, but it's out of stock
    expect(ids(filterProducts(all, { category: null, size: 'UK 8' }))).toEqual(['runner'])
  })

  it('can match nothing', () => {
    expect(filterProducts(all, { category: 'Accessories', size: 'UK 8' })).toEqual([])
  })
})

describe('sortProducts', () => {
  it('keeps the catalogue order for "featured"', () => {
    expect(ids(sortProducts(all, 'featured'))).toEqual(['runner', 'hoop', 'socks'])
  })

  it('sorts by price, low to high and high to low', () => {
    expect(ids(sortProducts(all, 'price-asc'))).toEqual(['socks', 'runner', 'hoop'])
    expect(ids(sortProducts(all, 'price-desc'))).toEqual(['hoop', 'runner', 'socks'])
  })

  it('puts the biggest discount first', () => {
    expect(ids(sortProducts(all, 'discount'))).toEqual(['socks', 'runner', 'hoop'])
  })

  it('does not change the list it was given', () => {
    sortProducts(all, 'price-asc')
    expect(ids(all)).toEqual(['runner', 'hoop', 'socks'])
  })
})

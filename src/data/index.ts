import couponsJson from './coupons.json'
import productsJson from './products.json'
import type { Coupon, Product } from './types'

// TypeScript reads JSON loosely (e.g. category and coupon type become any string),
// so we state once, here, that each file matches its type.
export const products = productsJson as Product[]
export const coupons = couponsJson as Coupon[]

export function findProduct(id: string): Product | undefined {
  return products.find((product) => product.id === id)
}

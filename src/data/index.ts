import productsJson from './products.json'
import type { Product } from './types'

// TypeScript reads JSON loosely (e.g. category becomes any string),
// so we state once, here, that the file matches our Product type.
export const products = productsJson as Product[]

import type { Category, Product } from '../data/types'
import { getDiscountPercent } from './pricing'

export const CATEGORIES: Category[] = ['Running', 'Lifestyle', 'Basketball', 'Skate', 'Accessories']
export const SHOE_SIZES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11']

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount'

// null means "no filter" (All categories, any size)
export type Filters = {
  category: Category | null
  size: string | null
}

// Keeps the products that match every chosen filter
export function filterProducts(products: Product[], filters: Filters): Product[] {
  return products.filter((product) => {
    if (filters.category && product.category !== filters.category) return false
    // A size only counts if it's in stock
    if (filters.size && !product.variants.some((v) => v.label === filters.size && v.inStock)) return false
    return true
  })
}

// Returns a sorted copy and leaves the original alone. "featured" keeps the
// catalogue order. Array.sort is stable, so products that tie keep their order too.
export function sortProducts(products: Product[], sort: SortOption): Product[] {
  const copy = [...products]
  switch (sort) {
    case 'featured':
      return copy
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price)
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price)
    case 'discount':
      return copy.sort((a, b) => getDiscountPercent(b.price, b.mrp) - getDiscountPercent(a.price, a.mrp))
  }
}

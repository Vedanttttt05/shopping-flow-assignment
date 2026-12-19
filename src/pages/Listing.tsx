import { useState } from 'react'
import { ProductCard } from '../components/ProductCard'
import { products } from '../data'
import type { Category } from '../data/types'
import { CATEGORIES, SHOE_SIZES, filterProducts, sortProducts, type SortOption } from '../lib/catalogue'
import { formatINR } from '../lib/format'
import { FREE_DELIVERY_THRESHOLD } from '../lib/pricing'
import './Listing.css'

const SORT_LABELS: Record<SortOption, string> = {
  featured: 'Featured',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
  discount: 'Biggest discount',
}

export function Listing() {
  const [category, setCategory] = useState<Category | null>(null) // null = All
  const [size, setSize] = useState<string | null>(null) // null = any size
  const [sort, setSort] = useState<SortOption>('featured')

  // Worked out on every render: 18 products is far too few to need caching
  const visible = sortProducts(filterProducts(products, { category, size }), sort)

  return (
    <div className="listing">
      <header className="listing__intro">
        <h1 className="listing__title">Shop the drop</h1>
        <p className="listing__lede">Free delivery on orders of {formatINR(FREE_DELIVERY_THRESHOLD)} and above.</p>
      </header>

      <div className="listing__controls">
        {/* aria-pressed tells screen readers which chip is on */}
        <div className="chips" role="group" aria-label="Category">
          {[null, ...CATEGORIES].map((option) => (
            <button
              key={option ?? 'all'}
              type="button"
              className="chip"
              aria-pressed={category === option}
              onClick={() => setCategory(option)}
            >
              {option ?? 'All'}
            </button>
          ))}
        </div>

        <div className="listing__selects">
          <label className="select">
            <span className="select__label">Sort by</span>
            <span className="select__control">
              <select value={sort} onChange={(event) => setSort(event.target.value as SortOption)}>
                {Object.entries(SORT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </span>
          </label>

          <label className="select">
            <span className="select__label">Size</span>
            <span className="select__control">
              {/* An empty value stands for "Any" */}
              <select value={size ?? ''} onChange={(event) => setSize(event.target.value || null)}>
                <option value="">Any</option>
                {SHOE_SIZES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </span>
          </label>
        </div>
      </div>

      {/* aria-live announces the new count when a filter changes */}
      <p className="listing__count" aria-live="polite">
        {visible.length} {visible.length === 1 ? 'product' : 'products'}
      </p>

      <ul className="listing__grid" role="list">
        {visible.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </div>
  )
}

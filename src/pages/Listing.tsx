import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ProductCard } from '../components/ProductCard'
import { Toast } from '../components/Toast'
import { VariantPicker } from '../components/VariantPicker'
import { products } from '../data'
import type { Category, Product } from '../data/types'
import { CATEGORIES, SHOE_SIZES, filterProducts, sortProducts, type SortOption } from '../lib/catalogue'
import { formatINR } from '../lib/format'
import { FREE_DELIVERY_THRESHOLD } from '../lib/pricing'
import { useBagStore } from '../store/bagStore'
import './Listing.css'

const SORT_LABELS: Record<SortOption, string> = {
  featured: 'Featured',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
  discount: 'Biggest discount',
}

// The mock data is ready at once; this short pause stands in for a network
// request, so the loading state can be seen and reviewed
const FAKE_LOAD_MS = 600

export function Listing() {
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState<Category | null>(null) // null = All
  const [size, setSize] = useState<string | null>(null) // null = any size
  const [sort, setSort] = useState<SortOption>('featured')
  const [picking, setPicking] = useState<Product | null>(null) // the product whose picker is open
  const [toast, setToast] = useState<string | null>(null)
  const add = useBagStore((state) => state.add)
  const chipsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), FAKE_LOAD_MS)
    return () => clearTimeout(timer) // don't update the page if the shopper has already left it
  }, [])

  // useCallback keeps the same function between renders, so the toast's timer isn't restarted
  const hideToast = useCallback(() => setToast(null), [])

  // Worked out on every render: 18 products is far too few to need caching
  const visible = sortProducts(filterProducts(products, { category, size }), sort)

  function addToBag(product: Product, variant: string) {
    add(product.id, variant)
    // The store says if that line was already at the limit of 10
    const { limitMessage, clearLimitMessage } = useBagStore.getState()
    setToast(limitMessage ?? 'Added to bag')
    clearLimitMessage()
  }

  function resetFilters() {
    setCategory(null)
    setSize(null)
    // The reset button disappears with the empty state, so move focus somewhere sensible
    chipsRef.current?.querySelector('button')?.focus()
  }

  let results: ReactNode
  if (loading) {
    results = <SkeletonGrid />
  } else if (visible.length === 0) {
    results = (
      <div className="listing__empty">
        <h2 className="listing__empty-title">Nothing matches these filters</h2>
        <p className="listing__empty-text">Try another category or size.</p>
        <button type="button" className="btn btn--dark" onClick={resetFilters}>
          Reset filters
        </button>
      </div>
    )
  } else {
    results = (
      <ul className="listing__grid" role="list">
        {visible.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} onAdd={setPicking} />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="listing">
      <header className="listing__intro">
        <h1 className="listing__title">Shop the drop</h1>
        <p className="listing__lede">Free delivery on orders of {formatINR(FREE_DELIVERY_THRESHOLD)} and above.</p>
      </header>

      <div className="listing__controls">
        {/* aria-pressed tells screen readers which chip is on */}
        <div className="chips" role="group" aria-label="Category" ref={chipsRef}>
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

      {/* aria-live announces the new count when loading ends or a filter changes */}
      <p className="listing__count" aria-live="polite">
        {loading ? 'Loading products…' : `${visible.length} ${visible.length === 1 ? 'product' : 'products'}`}
      </p>

      {results}

      {picking && (
        <VariantPicker
          product={picking}
          confirmLabel="Add to bag"
          onConfirm={(variant) => addToBag(picking, variant)}
          onClose={() => setPicking(null)}
        />
      )}

      <Toast message={toast} onDone={hideToast} />
    </div>
  )
}

// Grey placeholder cards in the shape of the real ones, so nothing jumps when they load.
// Hidden from screen readers: the "Loading products…" line above speaks for them.
function SkeletonGrid() {
  return (
    <ul className="listing__grid" aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => (
        <li key={index} className="skeleton">
          <div className="skeleton__block skeleton__image" />
          <div className="skeleton__block skeleton__line skeleton__line--short" />
          <div className="skeleton__block skeleton__line" />
          <div className="skeleton__block skeleton__line skeleton__line--price" />
          <div className="skeleton__block skeleton__button" />
        </li>
      ))}
    </ul>
  )
}

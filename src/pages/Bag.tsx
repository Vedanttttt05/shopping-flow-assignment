import { useCallback, useRef, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { Link } from 'react-router-dom'
import { BagLine } from '../components/BagLine'
import { CouponRow } from '../components/CouponRow'
import { BagIcon } from '../components/icons'
import { PriceBreakdown } from '../components/PriceBreakdown'
import { Toast } from '../components/Toast'
import { VariantPicker } from '../components/VariantPicker'
import { findProduct } from '../data'
import type { Product } from '../data/types'
import { formatINR } from '../lib/format'
import { selectItemCount, useBagStore, useBagTotals, useCouponRecheck, type BagItem } from '../store/bagStore'
import './Bag.css'

type Line = { item: BagItem; product: Product }

// A line is one product in one size, so the pair identifies it
function lineKey(productId: string, variant: string) {
  return `${productId}-${variant}`
}

// Pairs each bag line with its product. A line whose product is no longer sold is left out.
function withProducts(items: BagItem[]): Line[] {
  const lines: Line[] = []
  for (const item of items) {
    const product = findProduct(item.productId)
    if (product) lines.push({ item, product })
  }
  return lines
}

export function Bag() {
  useCouponRecheck()
  const items = useBagStore((state) => state.items)
  const itemCount = useBagStore(selectItemCount)
  const totals = useBagTotals()
  const remove = useBagStore((state) => state.remove)
  const changeVariant = useBagStore((state) => state.changeVariant)
  const [editing, setEditing] = useState<Line | null>(null) // the line whose picker is open
  const [changedKey, setChangedKey] = useState<string | null>(null) // the line to focus after a change
  const [toast, setToast] = useState<string | null>(null)
  const hideToast = useCallback(() => setToast(null), [])
  const headingRef = useRef<HTMLHeadingElement>(null)

  const lines = withProducts(items)

  function removeLine({ item, product }: Line) {
    // flushSync makes React update the page straight away, so if that was the
    // last item, the empty-bag heading is already there for the focus below
    flushSync(() => remove(item.productId, item.variant))
    setToast(`Removed ${product.name}`)
    // The remove button is gone with its line, so put keyboard focus somewhere sensible
    headingRef.current?.focus()
  }

  // Jumps to the price breakdown and moves keyboard focus there too
  function showPriceDetails() {
    const heading = document.getElementById('price-details')
    heading?.scrollIntoView({ block: 'start' })
    heading?.focus({ preventScroll: true }) // already scrolled, don't scroll again
  }

  function updateVariant({ item }: Line, variant: string) {
    changeVariant(item.productId, item.variant, variant)
    setChangedKey(lineKey(item.productId, variant))
    // Merging into a line that already has that size can hit the limit of 10
    const { limitMessage, clearLimitMessage } = useBagStore.getState()
    if (limitMessage) {
      setToast(limitMessage)
      clearLimitMessage()
    }
  }

  const isEmpty = lines.length === 0

  return (
    <div className={isEmpty ? 'bag' : 'bag bag--filled'}>
      {isEmpty ? (
        <EmptyBag headingRef={headingRef} />
      ) : (
        <>
          <div className="bag__main">
            <div className="bag__head">
              {/* tabIndex={-1}: can be focused from code, but isn't a Tab stop */}
              <h1 className="bag__title" ref={headingRef} tabIndex={-1}>
                Your bag
              </h1>
              <p className="bag__count">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </p>
            </div>

            <ul className="bag__lines" role="list">
              {lines.map((line) => {
                const key = lineKey(line.item.productId, line.item.variant)
                return (
                  <BagLine
                    key={key}
                    item={line.item}
                    product={line.product}
                    focusChange={key === changedKey}
                    onChangeVariant={() => setEditing(line)}
                    onRemove={() => removeLine(line)}
                  />
                )
              })}
            </ul>
          </div>

          {/* Below the lines on phones; a column on the right on wide screens */}
          <aside className="bag__summary" aria-label="Order summary">
            <CouponRow discount={totals.couponDiscount} />
            <PriceBreakdown totals={totals} />
            {/* Wide screens only: phones get the same link in the bar below */}
            <Link to="/checkout" className="btn btn--accent btn--block bag__cta">
              Proceed to checkout
            </Link>
          </aside>

          {/* Phones only: stays on screen just above the footer */}
          <div className="checkout-bar">
            <button type="button" className="checkout-bar__total" onClick={showPriceDetails}>
              <span className="checkout-bar__amount">{formatINR(totals.payable)}</span>
              <span className="checkout-bar__hint">View price details</span>
            </button>
            <Link to="/checkout" className="btn btn--accent">
              Proceed to checkout
            </Link>
          </div>
        </>
      )}

      {editing && (
        <VariantPicker
          product={editing.product}
          initialVariant={editing.item.variant}
          confirmLabel={`Update ${editing.product.variantName.toLowerCase()}`}
          onConfirm={(variant) => updateVariant(editing, variant)}
          onClose={() => setEditing(null)}
        />
      )}

      <Toast message={toast} onDone={hideToast} />
    </div>
  )
}

type EmptyBagProps = {
  headingRef: RefObject<HTMLHeadingElement | null>
}

function EmptyBag({ headingRef }: EmptyBagProps) {
  return (
    <div className="bag-empty">
      <div className="bag-empty__icon">
        <BagIcon size={32} />
      </div>
      <h1 className="bag-empty__title" ref={headingRef} tabIndex={-1}>
        Your bag is empty
      </h1>
      <p className="bag-empty__text">Pick a pair from the drop and it will wait for you here.</p>
      <Link to="/" className="btn btn--dark">
        Start shopping
      </Link>
    </div>
  )
}

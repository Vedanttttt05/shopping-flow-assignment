import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { formatINR } from '../lib/format'
import type { Totals } from '../lib/pricing'
import type { ProductLine } from '../store/bagStore'
import { CouponMessage } from './CouponMessage'
import { ChevronUpIcon } from './icons'
import { PriceBreakdown } from './PriceBreakdown'
import './OrderSummary.css'

type Props = {
  lines: ProductLine[]
  totals: Totals
  itemCount: number
  children?: ReactNode // the pay button, added by the checkout page
}

// One element, two layouts (see the CSS):
// - phones: a bar fixed above the footer showing the amount; its button opens
//   the full details above the bar
// - wide screens: a column beside the form with the details always showing
export function OrderSummary({ lines, totals, itemCount, children }: Props) {
  const [open, setOpen] = useState(false) // phones only: are the details showing?
  const toggleRef = useRef<HTMLButtonElement>(null)
  const itemLabel = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`

  // Escape closes the details, like other panels that pop up
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape' && open) {
      setOpen(false)
      toggleRef.current?.focus()
    }
  }

  return (
    <aside className="summary" aria-labelledby="summary-title" onKeyDown={handleKeyDown}>
      {/* hidden: closed on phones until the button opens it; wide screens show it anyway */}
      <div id="summary-details" className="summary__details" hidden={!open}>
        <section className="summary__items">
          <h2 id="summary-title" className="summary__title">
            Order summary <span className="summary__count">{itemLabel}</span>
          </h2>
          <ul className="summary__list" role="list">
            {lines.map(({ item, product }) => (
              <li key={`${item.productId}-${item.variant}`} className="summary-item">
                {/* Empty alt: the name beside it says what it is */}
                <img className="summary-item__image" src={product.image} alt="" width={48} height={48} />
                <div className="summary-item__info">
                  <p className="summary-item__name">{product.name}</p>
                  <p className="summary-item__meta">
                    {item.variant}, Qty {item.qty}
                  </p>
                </div>
                <p className="summary-item__price">{formatINR(product.price * item.qty)}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Wrapped together so the message's own margin spaces it from the breakdown */}
        <div>
          <CouponMessage />
          <PriceBreakdown totals={totals} />
        </div>
      </div>

      <div className="summary__bar">
        <button
          ref={toggleRef}
          type="button"
          className="summary__toggle"
          aria-expanded={open}
          aria-controls="summary-details"
          onClick={() => setOpen(!open)}
        >
          <span className="summary__amount">{formatINR(totals.payable)}</span>
          <span className="summary__toggle-text">
            {itemLabel}, {open ? 'hide' : 'view'} details
            <ChevronUpIcon size={14} />
          </span>
        </button>
        {children}
      </div>
    </aside>
  )
}

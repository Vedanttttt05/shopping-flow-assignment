import { formatINR } from '../lib/format'
import type { Totals } from '../lib/pricing'
import './PriceBreakdown.css'

type Props = {
  totals: Totals
}

// "−₹200": a real minus sign (U+2212), which screen readers say as "minus"
function minus(amount: number) {
  return `−${formatINR(amount)}`
}

// Display only: every number comes worked out from lib/pricing via the store
export function PriceBreakdown({ totals }: Props) {
  const saving = totals.discount + totals.couponDiscount

  return (
    <section className="breakdown" aria-labelledby="price-details">
      {/* tabIndex={-1}: the bag's "View price details" button can move focus here */}
      <h2 id="price-details" className="breakdown__title" tabIndex={-1}>
        Price details
      </h2>

      <dl className="breakdown__rows">
        <div className="breakdown__row">
          <dt>Total MRP</dt>
          <dd>{formatINR(totals.totalMrp)}</dd>
        </div>
        {totals.discount > 0 && (
          <div className="breakdown__row">
            <dt>Discount on MRP</dt>
            <dd className="breakdown__minus">{minus(totals.discount)}</dd>
          </div>
        )}
        {totals.couponDiscount > 0 && (
          <div className="breakdown__row">
            <dt>Coupon discount</dt>
            <dd className="breakdown__minus">{minus(totals.couponDiscount)}</dd>
          </div>
        )}
        <div className="breakdown__row">
          <dt>Delivery fee</dt>
          <dd className={totals.deliveryFee === 0 ? 'breakdown__minus' : undefined}>
            {totals.deliveryFee === 0 ? 'Free' : formatINR(totals.deliveryFee)}
          </dd>
        </div>
        <div className="breakdown__row breakdown__row--total">
          <dt>Amount payable</dt>
          <dd>{formatINR(totals.payable)}</dd>
        </div>
      </dl>

      {totals.amountForFreeDelivery > 0 && (
        <p className="breakdown__note">
          Add <strong>{formatINR(totals.amountForFreeDelivery)}</strong> more for free delivery
        </p>
      )}
      {saving > 0 && <p className="breakdown__saving">You're saving {formatINR(saving)} on this order</p>}
    </section>
  )
}

import type { Coupon } from '../data/types'
import { formatDate, formatINR } from '../lib/format'
import './CouponCard.css'

type Props = {
  coupon: Coupon
  discount?: number // what it takes off this bag; set for usable coupons
  reason?: string // why it can't be used; set only for unusable coupons
  applied?: boolean
  best?: boolean // saves the most on this bag
  onApply?: () => void
  onRemove?: () => void
}

export function CouponCard({ coupon, discount = 0, reason, applied = false, best = false, onApply, onRemove }: Props) {
  const available = reason === undefined
  let className = 'coupon-card'
  if (!available) className += ' coupon-card--off'
  if (best) className += ' coupon-card--best'

  return (
    <li className={className}>
      <div className="coupon-card__head">
        <span className="coupon-card__code">{coupon.code}</span>
        {best && <span className="coupon-card__tag coupon-card__tag--best">Best offer</span>}
        {applied && <span className="coupon-card__tag">Applied</span>}
      </div>

      <h3 className="coupon-card__title">{coupon.title}</h3>
      <p className="coupon-card__desc">{coupon.description}</p>
      <p className="coupon-card__terms">
        <span>Min order {formatINR(coupon.minOrder)}</span>
        <span>Valid till {formatDate(coupon.expiry)}</span>
      </p>

      <div className="coupon-card__foot">
        {available ? (
          <>
            <p className="coupon-card__saving">You save {formatINR(discount)}</p>
            {/* One button for both actions, so keyboard focus stays on it when it switches */}
            <button
              type="button"
              className={applied ? 'btn btn--outline' : 'btn btn--dark'}
              onClick={applied ? onRemove : onApply}
            >
              {applied ? 'Remove' : 'Apply'}
              <span className="visually-hidden"> {coupon.code}</span>
            </button>
          </>
        ) : (
          <p className="coupon-card__reason">{reason}</p>
        )}
      </div>
    </li>
  )
}

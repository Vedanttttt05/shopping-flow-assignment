import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatINR } from '../lib/format'
import { useBagStore } from '../store/bagStore'
import { CouponMessage } from './CouponMessage'
import { ChevronRightIcon, TagIcon } from './icons'
import './CouponRow.css'

type Props = {
  discount: number // what the applied coupon takes off, from the bag totals
}

export function CouponRow({ discount }: Props) {
  const code = useBagStore((state) => state.appliedCouponCode)
  const removeCoupon = useBagStore((state) => state.removeCoupon)
  const linkRef = useRef<HTMLAnchorElement>(null)
  const [removed, setRemoved] = useState(false)

  // The Remove button disappears with the coupon. Once the "Apply coupon"
  // link has taken its place, move keyboard focus onto it.
  useEffect(() => {
    if (removed) linkRef.current?.focus()
  }, [removed])

  function handleRemove() {
    removeCoupon()
    setRemoved(true)
  }

  return (
    <div className="coupon">
      <CouponMessage />

      {code ? (
        <div className="coupon__row">
          <TagIcon />
          <div className="coupon__text">
            <p className="coupon__code">{code} applied</p>
            <p className="coupon__saving">You save {formatINR(discount)}</p>
          </div>
          <button type="button" className="link-btn" aria-label={`Remove coupon ${code}`} onClick={handleRemove}>
            Remove
          </button>
        </div>
      ) : (
        <Link to="/coupons" ref={linkRef} className="coupon__row coupon__row--link">
          <TagIcon />
          <span className="coupon__text coupon__label">Apply coupon</span>
          <ChevronRightIcon />
        </Link>
      )}
    </div>
  )
}

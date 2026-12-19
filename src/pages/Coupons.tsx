import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CouponCard } from '../components/CouponCard'
import { CouponCodeForm } from '../components/CouponCodeForm'
import { EmptyBag } from '../components/EmptyBag'
import { ChevronLeftIcon } from '../components/icons'
import { Toast } from '../components/Toast'
import { coupons } from '../data'
import { findBestCoupon, splitCoupons } from '../lib/coupons'
import { formatINR } from '../lib/format'
import { selectItemCount, selectTotals, useBagStore, useBagTotals, useCouponRecheck } from '../store/bagStore'
import './Coupons.css'

export function Coupons() {
  useCouponRecheck()
  const navigate = useNavigate()
  const itemCount = useBagStore(selectItemCount)
  const { subtotal } = useBagTotals()
  const appliedCode = useBagStore((state) => state.appliedCouponCode)
  const applyCoupon = useBagStore((state) => state.applyCoupon)
  const removeCoupon = useBagStore((state) => state.removeCoupon)
  const [toast, setToast] = useState<string | null>(null)
  const hideToast = useCallback(() => setToast(null), [])
  // The time is read once, when the page opens, so the lists can't shift while
  // the shopper is reading them (React expects rendering to give the same result each time)
  const [now] = useState(() => new Date())

  if (itemCount === 0) {
    return <EmptyBag text="Coupons work on what's in your bag. Add a pair first, then come back to save." />
  }

  const { available, unavailable } = splitCoupons(coupons, subtotal, now)
  const best = findBestCoupon(available)

  // Used by both the cards and the typed code. If the coupon is applied, goes back
  // to the bag, which shows a toast; otherwise returns the store's reason.
  function apply(code: string): string | null {
    const error = applyCoupon(code)
    if (error) return error
    // Read after applying: a typed code may have been in lower case
    const state = useBagStore.getState()
    const { couponDiscount } = selectTotals(state)
    navigate('/bag', { state: { toast: `${state.appliedCouponCode} applied: you save ${formatINR(couponDiscount)}` } })
    return null
  }

  function applyFromCard(code: string) {
    const error = apply(code)
    if (error) setToast(error) // rare: e.g. the coupon expired while this page was open
  }

  function remove() {
    removeCoupon()
    setToast('Coupon removed')
  }

  return (
    <div className="coupons">
      <Link to="/bag" className="back-link">
        <ChevronLeftIcon />
        Back to bag
      </Link>

      <h1 className="coupons__title">Coupons</h1>
      <p className="coupons__lede">For your bag of {formatINR(subtotal)}. One coupon per order.</p>

      <div className="coupons__entry">
        <CouponCodeForm onApply={apply} />
      </div>

      <section className="coupons__section" aria-labelledby="available-title">
        <h2 id="available-title" className="coupons__heading">
          Available <span className="coupons__count">{available.length}</span>
        </h2>
        {available.length === 0 ? (
          <p className="coupons__none">None for this bag yet. Add a little more to unlock one below.</p>
        ) : (
          <ul className="coupons__list" role="list">
            {available.map(({ coupon, discount }) => (
              <CouponCard
                key={coupon.code}
                coupon={coupon}
                discount={discount}
                applied={coupon.code === appliedCode}
                best={coupon.code === best?.code}
                onApply={() => applyFromCard(coupon.code)}
                onRemove={remove}
              />
            ))}
          </ul>
        )}
      </section>

      {unavailable.length > 0 && (
        <section className="coupons__section" aria-labelledby="unavailable-title">
          <h2 id="unavailable-title" className="coupons__heading">
            Unavailable <span className="coupons__count">{unavailable.length}</span>
          </h2>
          <ul className="coupons__list" role="list">
            {unavailable.map(({ coupon, reason }) => (
              <CouponCard key={coupon.code} coupon={coupon} reason={reason} />
            ))}
          </ul>
        </section>
      )}

      <Toast message={toast} onDone={hideToast} />
    </div>
  )
}

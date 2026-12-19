import { useBagStore } from '../store/bagStore'
import { CloseIcon } from './icons'
import './CouponMessage.css'

// Says why the store took a coupon off (e.g. the bag dropped below its minimum),
// with a button to dismiss it. Used on the bag and checkout screens.
export function CouponMessage() {
  const message = useBagStore((state) => state.couponMessage)
  const clearCouponMessage = useBagStore((state) => state.clearCouponMessage)

  return (
    // Always in the page, so screen readers announce a message as soon as it appears
    <div role="status">
      {message && (
        <div className="coupon-message">
          <p>{message}</p>
          <button type="button" className="icon-btn" aria-label="Dismiss message" onClick={clearCouponMessage}>
            <CloseIcon size={18} />
          </button>
        </div>
      )}
    </div>
  )
}

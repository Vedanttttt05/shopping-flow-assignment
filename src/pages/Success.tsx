import { useEffect, useRef } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { addressLines } from '../lib/address'
import { formatDateTime, formatDay, formatINR } from '../lib/format'
import type { Order } from '../lib/order'
import { useBagStore } from '../store/bagStore'
import './Success.css'

type SuccessState = { order?: Order; bagCleared?: boolean } | null

export function Success() {
  const location = useLocation()
  const navigate = useNavigate()
  // The order arrives with the navigation from checkout. Opened any other way
  // (typed in, bookmarked) there's no order, so there's nothing to show.
  const state = location.state as SuccessState
  const order = state?.order
  const bagCleared = state?.bagCleared ?? false
  const headingRef = useRef<HTMLHeadingElement>(null)
  const clearBag = useBagStore((store) => store.clear)

  // The payment went through, so empty the bag and coupon. It's done here, not in
  // checkout, because an empty bag there triggers checkout's redirect to /bag.
  // The note saved in this history entry makes it happen once: coming Back here
  // later must not empty a bag the shopper has filled again since.
  useEffect(() => {
    if (order && !bagCleared) {
      clearBag()
      navigate(location.pathname, { replace: true, state: { order, bagCleared: true } })
    }
  }, [order, bagCleared, clearBag, navigate, location.pathname])

  // The Pay button that had focus is gone, so start screen readers at the heading
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  if (!order) {
    return <Navigate to="/" replace />
  }

  const { address } = order

  return (
    <div className="success">
      <div className="success__head">
        <svg className="success-mark" viewBox="0 0 52 52" aria-hidden="true">
          <circle className="success-mark__circle" cx="26" cy="26" r="25" />
          {/* pathLength="1" lets the CSS treat the tick's length as 1, to draw it in */}
          <path className="success-mark__check" d="M15 27l7 7 15-15" pathLength="1" />
        </svg>
        <h1 ref={headingRef} tabIndex={-1} className="success__title">
          {order.cashOnDelivery ? 'Order placed' : 'Payment successful'}
        </h1>
        <p className="success__lede">
          {order.cashOnDelivery
            ? `Pay ${formatINR(order.amount)} in cash or by UPI when your order arrives.`
            : `We've received ${formatINR(order.amount)} and your order is confirmed.`}
        </p>
      </div>

      <section className="success-panel" aria-labelledby="details-title">
        <h2 id="details-title" className="success-panel__title">
          Order details
        </h2>
        <dl className="success-details">
          <div className="success-details__row">
            <dt>Order ID</dt>
            <dd className="success-details__id">{order.id}</dd>
          </div>
          <div className="success-details__row">
            <dt>{order.cashOnDelivery ? 'To pay on delivery' : 'Amount paid'}</dt>
            <dd>{formatINR(order.amount)}</dd>
          </div>
          <div className="success-details__row">
            <dt>Payment method</dt>
            <dd>{order.paymentLabel}</dd>
          </div>
          <div className="success-details__row">
            <dt>Placed on</dt>
            <dd>{formatDateTime(order.placedAt)}</dd>
          </div>
        </dl>
      </section>

      <section className="success-panel" aria-labelledby="delivery-title">
        <h2 id="delivery-title" className="success-panel__title">
          Arriving {formatDay(order.deliveryFrom)} to {formatDay(order.deliveryTo)}
        </h2>
        <p className="success-address">
          <span className="success-address__name">{address.name}</span>
          {addressLines(address).map((line) => (
            <span key={line}>{line}</span>
          ))}
          <span>{address.phone}</span>
        </p>
      </section>

      <section className="success-panel" aria-labelledby="items-title">
        <h2 id="items-title" className="success-panel__title">
          {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
        </h2>
        <ul className="success-items">
          {order.items.map((item) => (
            <li key={`${item.productId}-${item.variant}`} className="success-item">
              <img className="success-item__image" src={item.image} alt="" width={56} height={56} />
              <span className="success-item__text">
                <span className="success-item__name">{item.name}</span>
                <span className="success-item__meta">
                  {item.variant}, Qty {item.qty}
                </span>
              </span>
              <span className="success-item__price">{formatINR(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
      </section>

      <Link to="/" className="btn btn--dark success__cta">
        Continue shopping
      </Link>
    </div>
  )
}

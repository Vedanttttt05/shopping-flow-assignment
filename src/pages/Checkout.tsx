import { useCouponRecheck } from '../store/bagStore'

export function Checkout() {
  useCouponRecheck()
  return <h1>Checkout</h1>
}

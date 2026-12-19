import { useCouponRecheck } from '../store/bagStore'

export function Bag() {
  useCouponRecheck()
  return <h1>Your bag</h1>
}

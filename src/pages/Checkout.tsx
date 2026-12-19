import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AddressSection } from '../components/AddressSection'
import { ChevronLeftIcon } from '../components/icons'
import { OrderSummary } from '../components/OrderSummary'
import { PayButton } from '../components/PayButton'
import { PaymentSection } from '../components/PaymentSection'
import { savedAddress } from '../data/address'
import type { Address } from '../data/types'
import { createOrder } from '../lib/order'
import { describePayment, EMPTY_PAYMENT, getPaymentProblem, mockPay, type PaymentDetails } from '../lib/payment'
import { selectItemCount, useBagStore, useBagTotals, useCouponRecheck, withProducts } from '../store/bagStore'
import './Checkout.css'

export function Checkout() {
  useCouponRecheck()
  const navigate = useNavigate()
  const items = useBagStore((state) => state.items)
  const itemCount = useBagStore(selectItemCount)
  const totals = useBagTotals()
  const lines = withProducts(items)
  // Addresses are mocked: the saved one plus any added here, kept only while the page is open
  const [addresses, setAddresses] = useState<Address[]>([savedAddress])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [editingAddress, setEditingAddress] = useState(false)
  // Payment details stay in this page's state only: never saved, so card details can't leak
  const [payment, setPayment] = useState<PaymentDetails>(EMPTY_PAYMENT)
  const [processing, setProcessing] = useState(false)
  const [payError, setPayError] = useState<string | null>(null) // why the last payment failed
  // A ref changes at once, unlike state, so it can block a second tap that
  // arrives before React has re-rendered the button
  const payingRef = useRef(false)

  // Nothing to check out: back to the bag, which explains it's empty
  if (items.length === 0) {
    return <Navigate to="/bag" replace />
  }

  // What still stops the shopper paying, or null when they can
  const problem = editingAddress ? 'Confirm your delivery address' : getPaymentProblem(payment, totals.payable)

  function addAddress(address: Address) {
    setAddresses([...addresses, address])
    setSelectedIndex(addresses.length) // the new one is last in the list
  }

  async function pay() {
    if (payingRef.current || problem !== null) return
    payingRef.current = true
    setProcessing(true)
    setPayError(null)

    const result = await mockPay(payment)
    payingRef.current = false
    setProcessing(false)

    if (!result.ok) {
      setPayError(result.error)
      return
    }

    const order = createOrder({
      lines,
      amount: totals.payable,
      paymentLabel: describePayment(payment), // e.g. "Visa •••• 1111": never the full number
      cashOnDelivery: payment.method === 'cod',
      address: addresses[selectedIndex],
      now: new Date(),
    })
    // replace: Back from the success page skips this already-paid checkout
    navigate('/success', { replace: true, state: { order } })
  }

  function retry() {
    // Retry disappears with the error, so move focus to the Pay button first,
    // where the shopper then hears the payment processing
    document.getElementById('pay-button')?.focus()
    pay()
  }

  function changePayment(changes: Partial<PaymentDetails>) {
    setPayError(null) // the details changed, so the old error no longer applies
    // "previous =>" so quick changes in a row each build on the latest details
    setPayment((previous) => ({ ...previous, ...changes }))
  }

  return (
    <div className="checkout">
      <div className="checkout__main">
        <Link to="/bag" className="back-link">
          <ChevronLeftIcon />
          Back to bag
        </Link>
        <h1 className="checkout__title">Checkout</h1>

        <AddressSection
          addresses={addresses}
          selectedIndex={selectedIndex}
          editing={editingAddress}
          disabled={processing}
          onEditingChange={setEditingAddress}
          onSelect={setSelectedIndex}
          onAdd={addAddress}
        />

        <PaymentSection
          details={payment}
          onChange={changePayment}
          payable={totals.payable}
          disabled={processing}
          error={payError}
          onRetry={retry}
        />
      </div>

      <OrderSummary lines={lines} totals={totals} itemCount={itemCount}>
        <PayButton
          amount={totals.payable}
          cashOnDelivery={payment.method === 'cod'}
          problem={problem}
          processing={processing}
          onPay={pay}
        />
      </OrderSummary>
    </div>
  )
}

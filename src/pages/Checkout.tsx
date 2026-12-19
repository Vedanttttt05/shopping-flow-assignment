import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { AddressSection } from '../components/AddressSection'
import { ChevronLeftIcon } from '../components/icons'
import { OrderSummary } from '../components/OrderSummary'
import { PaymentSection } from '../components/PaymentSection'
import { savedAddress } from '../data/address'
import type { Address } from '../data/types'
import { EMPTY_PAYMENT, type PaymentDetails } from '../lib/payment'
import { selectItemCount, useBagStore, useBagTotals, useCouponRecheck, withProducts } from '../store/bagStore'
import './Checkout.css'

export function Checkout() {
  useCouponRecheck()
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

  // Nothing to check out: back to the bag, which explains it's empty
  if (items.length === 0) {
    return <Navigate to="/bag" replace />
  }

  function addAddress(address: Address) {
    setAddresses([...addresses, address])
    setSelectedIndex(addresses.length) // the new one is last in the list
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
          onEditingChange={setEditingAddress}
          onSelect={setSelectedIndex}
          onAdd={addAddress}
        />

        <PaymentSection
          details={payment}
          // "previous =>" so quick changes in a row each build on the latest details
          onChange={(changes) => setPayment((previous) => ({ ...previous, ...changes }))}
          payable={totals.payable}
        />
      </div>

      <OrderSummary lines={lines} totals={totals} itemCount={itemCount} />
    </div>
  )
}

import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { AddressSection } from '../components/AddressSection'
import { ChevronLeftIcon } from '../components/icons'
import { savedAddress } from '../data/address'
import type { Address } from '../data/types'
import { useBagStore, useCouponRecheck } from '../store/bagStore'
import './Checkout.css'

export function Checkout() {
  useCouponRecheck()
  const items = useBagStore((state) => state.items)
  // Addresses are mocked: the saved one plus any added here, kept only while the page is open
  const [addresses, setAddresses] = useState<Address[]>([savedAddress])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [editingAddress, setEditingAddress] = useState(false)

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
      </div>
    </div>
  )
}

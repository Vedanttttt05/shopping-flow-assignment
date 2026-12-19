import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import type { Address } from '../data/types'
import {
  addressLines,
  EMPTY_ADDRESS_FORM,
  toAddress,
  validateAddress,
  type AddressField,
  type AddressForm,
} from '../lib/address'
import { TextField } from './TextField'
import './AddressSection.css'

type Props = {
  addresses: Address[]
  selectedIndex: number
  editing: boolean // true while choosing or adding an address; payment waits until it's false
  disabled?: boolean // while a payment is processing
  onEditingChange: (editing: boolean) => void
  onSelect: (index: number) => void
  onAdd: (address: Address) => void // the page adds it to the list and selects it
}

export function AddressSection({
  addresses,
  selectedIndex,
  editing,
  disabled = false,
  onEditingChange,
  onSelect,
  onAdd,
}: Props) {
  const [adding, setAdding] = useState(false) // showing the new address form
  const changeRef = useRef<HTMLButtonElement>(null)

  // Back to showing the chosen address. flushSync puts the Change button back
  // on the page straight away, so keyboard focus can return to it.
  function finish() {
    flushSync(() => {
      setAdding(false)
      onEditingChange(false)
    })
    changeRef.current?.focus()
  }

  function save(address: Address) {
    onAdd(address)
    finish()
  }

  return (
    <section className="checkout-section" aria-labelledby="address-title">
      <div className="checkout-section__head">
        <h2 id="address-title" className="checkout-section__title">
          Delivery address
        </h2>
        {!editing && (
          <button
            ref={changeRef}
            type="button"
            className="link-btn"
            aria-label="Change delivery address"
            disabled={disabled}
            onClick={() => onEditingChange(true)}
          >
            Change
          </button>
        )}
      </div>

      {!editing && <AddressCard address={addresses[selectedIndex]} />}

      {editing && !adding && (
        <>
          {/* Real radio buttons: arrow keys move between addresses */}
          <fieldset className="address-choice">
            <legend className="visually-hidden">Choose a delivery address</legend>
            {addresses.map((address, index) => (
              <label key={index} className="address-option">
                <input
                  type="radio"
                  name="address"
                  className="address-option__radio"
                  checked={index === selectedIndex}
                  onChange={() => onSelect(index)}
                  // The list only appears after a tap on Change, so focus can start here
                  autoFocus={index === selectedIndex}
                />
                <AddressCard address={address} />
              </label>
            ))}
          </fieldset>
          <div className="checkout-section__actions">
            <button type="button" className="btn btn--outline" onClick={() => setAdding(true)}>
              Add a new address
            </button>
            <button type="button" className="btn btn--dark" onClick={finish}>
              Deliver here
            </button>
          </div>
        </>
      )}

      {editing && adding && <NewAddressForm onSave={save} onCancel={() => setAdding(false)} />}
    </section>
  )
}

// Spans, not paragraphs, because this also sits inside a <label>,
// which may only hold text-level elements
function AddressCard({ address }: { address: Address }) {
  return (
    <span className="address-card">
      <span className="address-card__name">
        {address.name} <span className="address-card__label">{address.label}</span>
      </span>
      {addressLines(address).map((line) => (
        <span key={line}>{line}</span>
      ))}
      <span className="address-card__phone">{address.phone}</span>
    </span>
  )
}

type FormProps = {
  onSave: (address: Address) => void
  onCancel: () => void
}

const FIELD_ORDER: AddressField[] = ['name', 'phone', 'pincode', 'line1', 'city']

function NewAddressForm({ onSave, onCancel }: FormProps) {
  const [form, setForm] = useState<AddressForm>(EMPTY_ADDRESS_FORM)
  const [touched, setTouched] = useState<Partial<Record<AddressField, boolean>>>({})
  const errors = validateAddress(form)

  // Both use the "previous => next" form of setState, so each change builds on
  // the latest state. Saving marks every field touched and then moves focus,
  // which fires a blur; with a plain setTouched({ ...touched }) that blur would
  // start from an old copy and wipe out the "all touched" from the save.
  function update(field: AddressField, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }))
  }

  function touch(field: AddressField) {
    setTouched((previous) => ({ ...previous, [field]: true }))
  }

  // A field's error shows once the shopper has left that field (or tried to save)
  function errorFor(field: AddressField) {
    return touched[field] ? errors[field] : undefined
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const firstProblem = FIELD_ORDER.find((field) => errors[field])
    if (firstProblem) {
      // Show every error, and take the shopper to the first one
      setTouched({ name: true, phone: true, pincode: true, line1: true, city: true })
      document.getElementById(`address-${firstProblem}`)?.focus()
      return
    }
    onSave(toAddress(form))
  }

  // Keeps only digits, for the phone and pincode fields
  const digitsOnly = (value: string) => value.replace(/\D/g, '')

  return (
    <form className="address-form" onSubmit={handleSubmit} noValidate>
      <TextField
        id="address-name"
        label="Full name"
        autoComplete="name"
        autoFocus // the form only appears after a tap, so focus can start here
        value={form.name}
        onChange={(value) => update('name', value)}
        onBlur={() => touch('name')}
        error={errorFor('name')}
      />
      <div className="address-form__pair">
        <TextField
          id="address-phone"
          label="Mobile number"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={10}
          value={form.phone}
          onChange={(value) => update('phone', digitsOnly(value))}
          onBlur={() => touch('phone')}
          error={errorFor('phone')}
        />
        <TextField
          id="address-pincode"
          label="Pincode"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          value={form.pincode}
          onChange={(value) => update('pincode', digitsOnly(value))}
          onBlur={() => touch('pincode')}
          error={errorFor('pincode')}
        />
      </div>
      <TextField
        id="address-line1"
        label="Flat, house and street"
        autoComplete="street-address"
        value={form.line1}
        onChange={(value) => update('line1', value)}
        onBlur={() => touch('line1')}
        error={errorFor('line1')}
      />
      <TextField
        id="address-city"
        label="City"
        autoComplete="address-level2"
        value={form.city}
        onChange={(value) => update('city', value)}
        onBlur={() => touch('city')}
        error={errorFor('city')}
      />
      <div className="checkout-section__actions">
        <button type="button" className="btn btn--outline" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn--dark">
          Save and deliver here
        </button>
      </div>
    </form>
  )
}

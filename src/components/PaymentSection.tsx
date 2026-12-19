import { useState } from 'react'
import { formatINR } from '../lib/format'
import { UPI_APPS, upiIdError, type PaymentDetails, type PaymentMethod, type UpiChoice } from '../lib/payment'
import { TextField } from './TextField'
import './PaymentSection.css'

type Props = {
  details: PaymentDetails
  onChange: (changes: Partial<PaymentDetails>) => void // the page merges these into its state
  payable: number
  disabled?: boolean // while a payment is processing
}

const METHODS: { value: PaymentMethod; name: string; note: string }[] = [
  { value: 'upi', name: 'UPI', note: 'Google Pay, PhonePe, Paytm or any UPI ID' },
]

// One radio per method (arrow keys move between them). The chosen method's
// fields open right under it, so Tab goes from the radio straight into them.
export function PaymentSection({ details, onChange, payable, disabled = false }: Props) {
  return (
    <section className="checkout-section" aria-labelledby="payment-title">
      <div className="checkout-section__head">
        <h2 id="payment-title" className="checkout-section__title">
          Payment method
        </h2>
      </div>

      {/* disabled on a fieldset disables every input inside it */}
      <fieldset className="methods" aria-labelledby="payment-title" disabled={disabled}>
        {METHODS.map((method) => (
          <div key={method.value} className="method">
            <label className="method__option">
              <input
                type="radio"
                name="payment-method"
                className="method__radio"
                checked={details.method === method.value}
                onChange={() => onChange({ method: method.value })}
              />
              <span className="method__text">
                <span className="method__name">{method.name}</span>
                <span className="method__note">{method.note}</span>
              </span>
            </label>

            {details.method === 'upi' && method.value === 'upi' && (
              <div className="method__panel">
                <UpiPanel details={details} onChange={onChange} payable={payable} />
              </div>
            )}
          </div>
        ))}
      </fieldset>
    </section>
  )
}

const UPI_CHOICES: UpiChoice[] = [...UPI_APPS, 'id']

function UpiPanel({ details, onChange, payable }: Omit<Props, 'disabled'>) {
  const [idTouched, setIdTouched] = useState(false) // show the ID's error only after leaving it

  return (
    <>
      <fieldset className="method__choices">
        <legend className="method__legend">Pay with</legend>
        <div className="upi-grid">
          {UPI_CHOICES.map((choice) => (
            <label key={choice} className="option">
              <input
                type="radio"
                name="upi-choice"
                className="option__input"
                checked={details.upiChoice === choice}
                onChange={() => onChange({ upiChoice: choice })}
              />
              <span className="option__label">{choice === 'id' ? 'UPI ID' : choice}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {details.upiChoice === 'id' && (
        <TextField
          id="upi-id"
          label="UPI ID"
          inputMode="email" // the keyboard with @ on phones
          autoComplete="off"
          placeholder="name@bank"
          value={details.upiId}
          onChange={(value) => onChange({ upiId: value.trim() })}
          onBlur={() => setIdTouched(true)}
          error={idTouched ? (upiIdError(details.upiId) ?? undefined) : undefined}
          hint="The ID from your UPI app, like name@okicici"
        />
      )}

      {details.upiChoice !== null && details.upiChoice !== 'id' && (
        <p className="method__hint">
          You'll get a request in {details.upiChoice} to approve {formatINR(payable)}.
        </p>
      )}
    </>
  )
}

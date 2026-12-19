import { useState } from 'react'
import { ALL_BANKS, POPULAR_BANKS } from '../data/banks'
import { formatINR } from '../lib/format'
import {
  COD_UNAVAILABLE_REASON,
  isCodAvailable,
  UPI_APPS,
  upiIdError,
  validateCard,
  type CardDetails,
  type CardField,
  type PaymentDetails,
  type PaymentMethod,
  type UpiChoice,
} from '../lib/payment'
import { detectCardType, formatCardNumber, formatExpiry } from '../lib/validators'
import { TextField } from './TextField'
import './PaymentSection.css'

type Props = {
  details: PaymentDetails
  onChange: (changes: Partial<PaymentDetails>) => void // the page merges these into its state
  payable: number
  disabled?: boolean // while a payment is processing
  error?: string | null // why the last payment failed
  onRetry?: () => void
}

type MethodOption = { value: PaymentMethod; name: string; note: string; unavailable?: boolean }

// One radio per method (arrow keys move between them). The chosen method's
// fields open right under it, so Tab goes from the radio straight into them.
export function PaymentSection({ details, onChange, payable, disabled = false, error = null, onRetry }: Props) {
  const codAvailable = isCodAvailable(payable)
  const methods: MethodOption[] = [
    { value: 'upi', name: 'UPI', note: 'Google Pay, PhonePe, Paytm or any UPI ID' },
    { value: 'card', name: 'Credit or debit card', note: 'Visa, Mastercard and RuPay' },
    { value: 'netbanking', name: 'Net banking', note: 'All major banks' },
    {
      value: 'cod',
      name: 'Cash on delivery',
      // When it can't be chosen, the note says why
      note: codAvailable ? 'Pay in cash or by UPI when it arrives' : COD_UNAVAILABLE_REASON,
      unavailable: !codAvailable,
    },
  ]

  return (
    <section className="checkout-section" aria-labelledby="payment-title">
      <div className="checkout-section__head">
        <h2 id="payment-title" className="checkout-section__title">
          Payment method
        </h2>
      </div>

      {/* One wrapper, so the empty error region below adds no gap to the section */}
      <div>
        {/* Always in the page, so screen readers announce the error as it appears */}
        <div role="alert">
          {error && (
            <div className="pay-error">
              <p className="pay-error__title">Payment failed</p>
              <p className="pay-error__text">{error}</p>
              {/* Focus moves here when the error appears, next to the methods that fix it */}
              <button type="button" className="btn btn--dark" onClick={onRetry} autoFocus>
                Retry
              </button>
            </div>
          )}
        </div>

        {/* disabled on a fieldset disables every input inside it */}
        <fieldset className="methods" aria-labelledby="payment-title" disabled={disabled}>
          {methods.map((method) => (
            <div key={method.value} className={method.unavailable ? 'method method--unavailable' : 'method'}>
              <label className="method__option">
                <input
                  type="radio"
                  name="payment-method"
                  className="method__radio"
                  checked={details.method === method.value}
                  disabled={method.unavailable}
                  onChange={() => onChange({ method: method.value })}
                />
                <span className="method__text">
                  <span className="method__name">{method.name}</span>
                  <span className="method__note">{method.note}</span>
                </span>
              </label>

              {details.method === method.value && (
                <div className="method__panel">
                  {method.value === 'upi' && <UpiPanel details={details} onChange={onChange} payable={payable} />}
                  {method.value === 'card' && (
                    <CardPanel card={details.card} onChange={(card) => onChange({ card: { ...details.card, ...card } })} />
                  )}
                  {method.value === 'netbanking' && (
                    <BankPanel bank={details.bank} onChange={(bank) => onChange({ bank })} payable={payable} />
                  )}
                  {method.value === 'cod' && (
                    <p className="method__hint">Pay {formatINR(payable)} in cash or by UPI when your order arrives.</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </fieldset>
      </div>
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

type CardPanelProps = {
  card: CardDetails
  onChange: (changes: Partial<CardDetails>) => void
}

function CardPanel({ card, onChange }: CardPanelProps) {
  const [touched, setTouched] = useState<Partial<Record<CardField, boolean>>>({})
  const errors = validateCard(card)
  const network = detectCardType(card.number)

  function touch(field: CardField) {
    setTouched((previous) => ({ ...previous, [field]: true }))
  }

  // A field's error shows once the shopper has left it
  function errorFor(field: CardField) {
    return touched[field] ? errors[field] : undefined
  }

  return (
    <>
      <TextField
        id="card-number"
        label="Card number"
        inputMode="numeric"
        autoComplete="cc-number"
        maxLength={19} // 16 digits and 3 spaces
        placeholder="1234 5678 9012 3456"
        value={card.number}
        onChange={(value) => onChange({ number: formatCardNumber(value) })}
        onBlur={() => touch('number')}
        error={errorFor('number')}
        // The badge inside the field is visual; the hint tells screen readers the same thing
        hint={network === 'unknown' ? 'Visa, Mastercard or RuPay' : `${network} card`}
        suffix={network !== 'unknown' && <span className="card-network">{network}</span>}
      />
      <div className="card-pair">
        <TextField
          id="card-expiry"
          label="Expiry"
          inputMode="numeric"
          autoComplete="cc-exp"
          maxLength={5}
          placeholder="MM/YY"
          value={card.expiry}
          onChange={(value) => onChange({ expiry: formatExpiry(value) })}
          onBlur={() => touch('expiry')}
          error={errorFor('expiry')}
        />
        <TextField
          id="card-cvv"
          label="CVV"
          type="password" // shown as dots, like a PIN
          inputMode="numeric"
          autoComplete="cc-csc"
          maxLength={3}
          value={card.cvv}
          onChange={(value) => onChange({ cvv: value.replace(/\D/g, '') })}
          onBlur={() => touch('cvv')}
          error={errorFor('cvv')}
          hint="3 digits on the back"
        />
      </div>
      <TextField
        id="card-name"
        label="Name on card"
        autoComplete="cc-name"
        value={card.name}
        onChange={(value) => onChange({ name: value })}
        onBlur={() => touch('name')}
        error={errorFor('name')}
      />
    </>
  )
}

type BankPanelProps = {
  bank: string | null
  onChange: (bank: string) => void
  payable: number
}

// Popular banks as quick picks, every bank in the dropdown. Both set the same
// value, so picking SBI in either place shows as picked in both.
function BankPanel({ bank, onChange, payable }: BankPanelProps) {
  return (
    <>
      <fieldset className="method__choices">
        <legend className="method__legend">Popular banks</legend>
        <div className="bank-grid">
          {POPULAR_BANKS.map(({ name, short }) => (
            <label key={name} className="option">
              <input
                type="radio"
                name="bank"
                className="option__input"
                aria-label={name} // the pill shows "SBI"; screen readers hear the full name
                checked={bank === name}
                onChange={() => onChange(name)}
              />
              <span className="option__label">{short}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="field">
        <span className="field__label">Or choose from all banks</span>
        <span className="select__control">
          <select value={bank ?? ''} onChange={(event) => onChange(event.target.value)}>
            <option value="" disabled>
              Choose a bank
            </option>
            {ALL_BANKS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </span>
      </label>

      {bank && (
        <p className="method__hint">
          You'll sign in to {bank} to approve {formatINR(payable)}.
        </p>
      )}
    </>
  )
}

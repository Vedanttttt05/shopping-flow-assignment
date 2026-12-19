import { formatINR } from '../lib/format'
import './PayButton.css'

type Props = {
  amount: number
  cashOnDelivery: boolean
  problem: string | null // what still stops the shopper paying, or null when they can
  processing: boolean
  onPay: () => void
}

// The Pay button and one line of status beside it: the reason it's not ready yet,
// or the progress of the payment
export function PayButton({ amount, cashOnDelivery, problem, processing, onPay }: Props) {
  // Cash on delivery isn't paid now, so "Pay ₹X" would be wrong there; the amount still shows
  const label = cashOnDelivery ? `Place order · ${formatINR(amount)}` : `Pay ${formatINR(amount)}`

  let status = problem
  if (processing) status = cashOnDelivery ? 'Placing your order…' : 'Processing your payment. Keep this page open.'

  return (
    <>
      <button
        id="pay-button"
        type="button"
        className="btn btn--accent pay-button"
        // Not ready: truly disabled. Processing: aria-disabled instead, which says
        // "unavailable" to screen readers but keeps keyboard focus on the button.
        // The page ignores taps while processing.
        disabled={problem !== null}
        aria-disabled={processing || undefined}
        aria-describedby="pay-status"
        onClick={onPay}
      >
        {processing && <span className="spinner" aria-hidden="true" />}
        {processing ? 'Processing…' : label}
      </button>
      {/* Read out politely whenever it changes */}
      <p id="pay-status" className="pay-status" aria-live="polite">
        {status}
      </p>
    </>
  )
}

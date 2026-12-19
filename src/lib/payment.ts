import { isValidUpi } from './validators'

export type PaymentMethod = 'upi'

export const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm'] as const
export type UpiApp = (typeof UPI_APPS)[number] // 'Google Pay' | 'PhonePe' | 'Paytm'
// One of the quick picks, or 'id' to type a UPI ID instead
export type UpiChoice = UpiApp | 'id'

// Everything the payment section has collected. It lives only in the checkout
// page's state and is never saved, so nothing typed here outlives the page.
export type PaymentDetails = {
  method: PaymentMethod | null
  upiChoice: UpiChoice | null
  upiId: string
}

export const EMPTY_PAYMENT: PaymentDetails = {
  method: null,
  upiChoice: null,
  upiId: '',
}

// The message for the UPI ID field, or null when it's fine
export function upiIdError(upiId: string): string | null {
  if (upiId.trim() === '') return 'Enter your UPI ID'
  if (!isValidUpi(upiId)) return 'Enter a UPI ID like name@okicici'
  return null
}

// Why the shopper can't pay yet (shown beside the Pay button),
// or null when the chosen method has everything it needs
export function getPaymentProblem(details: PaymentDetails): string | null {
  switch (details.method) {
    case null:
      return 'Choose a payment method'
    case 'upi':
      if (details.upiChoice === null) return 'Choose a UPI app or enter your UPI ID'
      if (details.upiChoice === 'id' && upiIdError(details.upiId)) return 'Enter a valid UPI ID'
      return null
  }
}

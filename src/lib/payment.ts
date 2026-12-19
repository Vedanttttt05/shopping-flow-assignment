import { formatINR } from './format'
import { detectCardType, isValidCardNumber, isValidCvv, isValidExpiry, isValidName, isValidUpi } from './validators'

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cod'

// Cash on delivery is only offered below this amount
export const COD_LIMIT = 5000

export const UPI_APPS = ['Google Pay', 'PhonePe', 'Paytm'] as const
export type UpiApp = (typeof UPI_APPS)[number] // 'Google Pay' | 'PhonePe' | 'Paytm'
// One of the quick picks, or 'id' to type a UPI ID instead
export type UpiChoice = UpiApp | 'id'

export type CardDetails = {
  number: string // as shown, e.g. "4111 1111 1111 1111"
  expiry: string // "MM/YY"
  cvv: string
  name: string
}
export type CardField = keyof CardDetails
export type CardErrors = Partial<Record<CardField, string>> // only fields with a problem

// Everything the payment section has collected. It lives only in the checkout
// page's state and is never saved, so nothing typed here (card details
// included) outlives the page.
export type PaymentDetails = {
  method: PaymentMethod | null
  upiChoice: UpiChoice | null
  upiId: string
  card: CardDetails
  bank: string | null // for net banking
}

export const EMPTY_PAYMENT: PaymentDetails = {
  method: null,
  upiChoice: null,
  upiId: '',
  card: { number: '', expiry: '', cvv: '', name: '' },
  bank: null,
}

// The message for the UPI ID field, or null when it's fine
export function upiIdError(upiId: string): string | null {
  if (upiId.trim() === '') return 'Enter your UPI ID'
  if (!isValidUpi(upiId)) return 'Enter a UPI ID like name@okicici'
  return null
}

// One message per card field that needs fixing; an empty object means the card is complete.
// `now` decides whether the expiry has passed; tests pass a fixed date.
export function validateCard(card: CardDetails, now: Date = new Date()): CardErrors {
  const errors: CardErrors = {}

  const digits = card.number.replace(/ /g, '')
  if (digits === '') errors.number = 'Enter the card number'
  else if (digits.length < 16) errors.number = 'Enter all 16 digits'
  else if (!isValidCardNumber(digits)) errors.number = 'Check the number: a digit may be wrong'
  else if (detectCardType(digits) === 'unknown') errors.number = 'We accept Visa, Mastercard and RuPay'

  const month = Number(card.expiry.slice(0, 2))
  if (card.expiry === '') errors.expiry = 'Enter the expiry date'
  else if (!/^\d{2}\/\d{2}$/.test(card.expiry)) errors.expiry = 'Enter the expiry as MM/YY'
  else if (month < 1 || month > 12) errors.expiry = 'Enter a month from 01 to 12'
  else if (!isValidExpiry(card.expiry, now)) errors.expiry = 'This card has expired'

  if (card.cvv === '') errors.cvv = 'Enter the CVV'
  else if (!isValidCvv(card.cvv)) errors.cvv = 'Enter the 3-digit CVV'

  if (card.name.trim() === '') errors.name = 'Enter the name on the card'
  else if (card.name.trim().length < 2) errors.name = 'Enter the full name'
  else if (!isValidName(card.name)) errors.name = 'Use letters only'

  return errors
}

export function isCodAvailable(payable: number): boolean {
  return payable < COD_LIMIT
}

// Shown on the cash on delivery option when it can't be chosen
export const COD_UNAVAILABLE_REASON = `Only on orders under ${formatINR(COD_LIMIT)}`

// Why the shopper can't pay yet (shown beside the Pay button),
// or null when the chosen method has everything it needs
export function getPaymentProblem(details: PaymentDetails, payable: number, now: Date = new Date()): string | null {
  switch (details.method) {
    case null:
      return 'Choose a payment method'
    case 'upi':
      if (details.upiChoice === null) return 'Choose a UPI app or enter your UPI ID'
      if (details.upiChoice === 'id' && upiIdError(details.upiId)) return 'Enter a valid UPI ID'
      return null
    case 'card':
      if (Object.keys(validateCard(details.card, now)).length > 0) return 'Complete your card details'
      return null
    case 'netbanking':
      return details.bank === null ? 'Choose your bank' : null
    case 'cod':
      // The amount could have gone up after cash on delivery was picked
      return isCodAvailable(payable) ? null : COD_UNAVAILABLE_REASON
  }
}

// How the payment is shown on the receipt. For a card only the network and the
// last 4 digits are kept, e.g. "Visa •••• 1111": the full number never leaves the page.
export function describePayment(details: PaymentDetails): string {
  switch (details.method) {
    case 'upi':
      return details.upiChoice === 'id' ? `UPI (${details.upiId})` : `UPI (${details.upiChoice})`
    case 'card': {
      const digits = details.card.number.replace(/ /g, '')
      return `${detectCardType(digits)} •••• ${digits.slice(-4)}`
    }
    case 'netbanking':
      return `Net banking (${details.bank})`
    case 'cod':
      return 'Cash on delivery'
    case null:
      return ''
  }
}

export type PayResult = { ok: true } | { ok: false; error: string }

// A test UPI ID: paying with it always fails, to show what a failed payment looks like
export const FAILING_UPI_ID = 'fail@upi'

// A pretend payment gateway: waits about 2 seconds, then answers.
// Nothing is sent anywhere.
export function mockPay(details: PaymentDetails, delayMs = 2000): Promise<PayResult> {
  const fails = details.method === 'upi' && details.upiChoice === 'id' && details.upiId.toLowerCase() === FAILING_UPI_ID
  const result: PayResult = fails
    ? { ok: false, error: 'Your bank declined the UPI request. Retry, or choose another way to pay.' }
    : { ok: true }

  return new Promise((resolve) => {
    setTimeout(() => resolve(result), delayMs)
  })
}

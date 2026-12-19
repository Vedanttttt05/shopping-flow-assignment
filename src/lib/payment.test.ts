import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  describePayment,
  EMPTY_PAYMENT,
  getPaymentProblem,
  isCodAvailable,
  mockPay,
  upiIdError,
  validateCard,
  type CardDetails,
  type PaymentDetails,
} from './payment'

const upi: PaymentDetails = { ...EMPTY_PAYMENT, method: 'upi' }

// A fixed "today" (19 Dec 2026) so expiry checks give the same answer on any date
const now = new Date('2026-12-19T12:00:00+05:30')

const goodCard: CardDetails = {
  number: '4111 1111 1111 1111', // a standard Visa test number
  expiry: '08/28',
  cvv: '123',
  name: 'Aarav Mehta',
}

describe('upiIdError', () => {
  it('asks for an ID when the field is empty', () => {
    expect(upiIdError('  ')).toBe('Enter your UPI ID')
  })

  it('shows an example when the ID is not valid', () => {
    expect(upiIdError('aarav@')).toBe('Enter a UPI ID like name@okicici')
  })

  it('accepts a valid ID', () => {
    expect(upiIdError('aarav.mehta@okicici')).toBeNull()
  })
})

describe('getPaymentProblem', () => {
  const payable = 2798 // any amount under the cash on delivery limit

  it('asks for a method first', () => {
    expect(getPaymentProblem(EMPTY_PAYMENT, payable)).toBe('Choose a payment method')
  })

  it('asks for a UPI app or ID once UPI is chosen', () => {
    expect(getPaymentProblem(upi, payable)).toBe('Choose a UPI app or enter your UPI ID')
  })

  it('is ready with a UPI app picked', () => {
    expect(getPaymentProblem({ ...upi, upiChoice: 'PhonePe' }, payable)).toBeNull()
  })

  it('waits for a valid UPI ID when paying by ID', () => {
    expect(getPaymentProblem({ ...upi, upiChoice: 'id', upiId: 'aarav' }, payable)).toBe('Enter a valid UPI ID')
    expect(getPaymentProblem({ ...upi, upiChoice: 'id', upiId: 'aarav@okaxis' }, payable)).toBeNull()
  })

  it('ignores a half-typed UPI ID when an app is picked instead', () => {
    expect(getPaymentProblem({ ...upi, upiChoice: 'Paytm', upiId: 'aar' }, payable)).toBeNull()
  })

  it('waits for complete card details', () => {
    const card: PaymentDetails = { ...EMPTY_PAYMENT, method: 'card' }
    expect(getPaymentProblem(card, payable, now)).toBe('Complete your card details')
    expect(getPaymentProblem({ ...card, card: { ...goodCard, cvv: '12' } }, payable, now)).toBe(
      'Complete your card details',
    )
    expect(getPaymentProblem({ ...card, card: goodCard }, payable, now)).toBeNull()
  })

  it('waits for a bank to be chosen for net banking', () => {
    const netbanking: PaymentDetails = { ...EMPTY_PAYMENT, method: 'netbanking' }
    expect(getPaymentProblem(netbanking, payable)).toBe('Choose your bank')
    expect(getPaymentProblem({ ...netbanking, bank: 'Canara Bank' }, payable)).toBeNull()
  })

  it('allows cash on delivery only under ₹5,000', () => {
    const cod: PaymentDetails = { ...EMPTY_PAYMENT, method: 'cod' }
    expect(getPaymentProblem(cod, 4999)).toBeNull()
    expect(getPaymentProblem(cod, 5000)).toBe('Only on orders under ₹5,000')
  })
})

describe('isCodAvailable', () => {
  it('is offered below ₹5,000 and not from ₹5,000 up', () => {
    expect(isCodAvailable(4999)).toBe(true)
    expect(isCodAvailable(5000)).toBe(false)
    expect(isCodAvailable(28186)).toBe(false)
  })
})

describe('validateCard', () => {
  it('has no errors for a complete card', () => {
    expect(validateCard(goodCard, now)).toEqual({})
  })

  it('asks for every field of an empty card', () => {
    expect(validateCard(EMPTY_PAYMENT.card, now)).toEqual({
      number: 'Enter the card number',
      expiry: 'Enter the expiry date',
      cvv: 'Enter the CVV',
      name: 'Enter the name on the card',
    })
  })

  it('explains each way a card number can be wrong', () => {
    const numberError = (number: string) => validateCard({ ...goodCard, number }, now).number
    expect(numberError('4111 1111 1111')).toBe('Enter all 16 digits')
    expect(numberError('4111 1111 1111 1112')).toBe('Check the number: a digit may be wrong') // fails Luhn
    expect(numberError('3530 1113 3330 0000')).toBe('We accept Visa, Mastercard and RuPay') // passes Luhn, other network
    expect(numberError('5555 5555 5555 4444')).toBeUndefined() // Mastercard
    expect(numberError('6522 1111 1111 1119')).toBeUndefined() // RuPay
  })

  it('explains each way an expiry can be wrong', () => {
    const expiryError = (expiry: string) => validateCard({ ...goodCard, expiry }, now).expiry
    expect(expiryError('8/28')).toBe('Enter the expiry as MM/YY')
    expect(expiryError('13/28')).toBe('Enter a month from 01 to 12')
    expect(expiryError('00/28')).toBe('Enter a month from 01 to 12')
    expect(expiryError('11/26')).toBe('This card has expired')
    expect(expiryError('12/26')).toBeUndefined() // still valid until the end of this month
  })

  it('checks the CVV and the name', () => {
    expect(validateCard({ ...goodCard, cvv: '12' }, now).cvv).toBe('Enter the 3-digit CVV')
    expect(validateCard({ ...goodCard, name: 'A' }, now).name).toBe('Enter the full name')
    expect(validateCard({ ...goodCard, name: 'Aarav 2' }, now).name).toBe('Use letters only')
  })
})

describe('describePayment', () => {
  it('names the UPI app or ID', () => {
    expect(describePayment({ ...upi, upiChoice: 'Google Pay' })).toBe('UPI (Google Pay)')
    expect(describePayment({ ...upi, upiChoice: 'id', upiId: 'aarav@okaxis' })).toBe('UPI (aarav@okaxis)')
  })

  it('keeps only the network and last 4 digits of a card', () => {
    const card: PaymentDetails = { ...EMPTY_PAYMENT, method: 'card', card: goodCard }
    expect(describePayment(card)).toBe('Visa •••• 1111')
    expect(describePayment(card)).not.toContain('4111 1111')
  })

  it('names the bank, or cash on delivery', () => {
    expect(describePayment({ ...EMPTY_PAYMENT, method: 'netbanking', bank: 'Axis Bank' })).toBe(
      'Net banking (Axis Bank)',
    )
    expect(describePayment({ ...EMPTY_PAYMENT, method: 'cod' })).toBe('Cash on delivery')
  })
})

describe('mockPay', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('answers after about 2 seconds, not before', async () => {
    vi.useFakeTimers() // lets the test move the clock instead of really waiting
    let result: unknown = null
    mockPay({ ...upi, upiChoice: 'Paytm' }).then((answer) => (result = answer))

    await vi.advanceTimersByTimeAsync(1999)
    expect(result).toBeNull() // still processing

    await vi.advanceTimersByTimeAsync(1)
    expect(result).toEqual({ ok: true })
  })

  it('fails for the test ID fail@upi, whatever its case', async () => {
    vi.useFakeTimers()
    const failing = mockPay({ ...upi, upiChoice: 'id', upiId: 'Fail@UPI' })
    await vi.advanceTimersByTimeAsync(2000)
    expect(await failing).toEqual({
      ok: false,
      error: 'Your bank declined the UPI request. Retry, or choose another way to pay.',
    })
  })

  it('pays with any other UPI ID', async () => {
    vi.useFakeTimers()
    const paying = mockPay({ ...upi, upiChoice: 'id', upiId: 'aarav@okaxis' })
    await vi.advanceTimersByTimeAsync(2000)
    expect(await paying).toEqual({ ok: true })
  })
})
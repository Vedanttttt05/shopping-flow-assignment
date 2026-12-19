import { describe, expect, it } from 'vitest'
import { EMPTY_PAYMENT, getPaymentProblem, upiIdError, validateCard, type CardDetails, type PaymentDetails } from './payment'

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
  it('asks for a method first', () => {
    expect(getPaymentProblem(EMPTY_PAYMENT)).toBe('Choose a payment method')
  })

  it('asks for a UPI app or ID once UPI is chosen', () => {
    expect(getPaymentProblem(upi)).toBe('Choose a UPI app or enter your UPI ID')
  })

  it('is ready with a UPI app picked', () => {
    expect(getPaymentProblem({ ...upi, upiChoice: 'PhonePe' })).toBeNull()
  })

  it('waits for a valid UPI ID when paying by ID', () => {
    expect(getPaymentProblem({ ...upi, upiChoice: 'id', upiId: 'aarav' })).toBe('Enter a valid UPI ID')
    expect(getPaymentProblem({ ...upi, upiChoice: 'id', upiId: 'aarav@okaxis' })).toBeNull()
  })

  it('ignores a half-typed UPI ID when an app is picked instead', () => {
    expect(getPaymentProblem({ ...upi, upiChoice: 'Paytm', upiId: 'aar' })).toBeNull()
  })

  it('waits for complete card details', () => {
    const card: PaymentDetails = { ...EMPTY_PAYMENT, method: 'card' }
    expect(getPaymentProblem(card, now)).toBe('Complete your card details')
    expect(getPaymentProblem({ ...card, card: { ...goodCard, cvv: '12' } }, now)).toBe('Complete your card details')
    expect(getPaymentProblem({ ...card, card: goodCard }, now)).toBeNull()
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

import { describe, expect, it } from 'vitest'
import { EMPTY_PAYMENT, getPaymentProblem, upiIdError, type PaymentDetails } from './payment'

const upi: PaymentDetails = { ...EMPTY_PAYMENT, method: 'upi' }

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
})

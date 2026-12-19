import { describe, expect, it } from 'vitest'
import { savedAddress } from '../data/address'
import { addressLines, EMPTY_ADDRESS_FORM, toAddress, validateAddress, type AddressForm } from './address'

const goodForm: AddressForm = {
  name: 'Riya Sharma',
  phone: '9123456780',
  pincode: '560034',
  line1: '12 Lake View, 5th Cross',
  city: 'Bengaluru',
}

describe('validateAddress', () => {
  it('has no errors for a complete form', () => {
    expect(validateAddress(goodForm)).toEqual({})
  })

  it('asks for every field when the form is empty', () => {
    expect(validateAddress(EMPTY_ADDRESS_FORM)).toEqual({
      name: 'Enter a name',
      phone: 'Enter a phone number',
      pincode: 'Enter a pincode',
      line1: 'Enter the address',
      city: 'Enter a city',
    })
  })

  it('asks for more than one letter', () => {
    const errors = validateAddress({ ...goodForm, name: 'R', city: 'P' })
    expect(errors).toEqual({ name: 'Enter the full name', city: 'Enter the full city name' })
  })

  it('treats a field of only spaces as empty', () => {
    expect(validateAddress({ ...goodForm, city: '   ' }).city).toBe('Enter a city')
  })

  it('explains what is wrong with a filled-in field', () => {
    const errors = validateAddress({
      name: 'R2D2',
      phone: '12345',
      pincode: '011045',
      line1: 'Flat',
      city: 'Pune 1',
    })
    expect(errors).toEqual({
      name: 'Use letters only',
      phone: 'Enter a 10-digit mobile number',
      pincode: 'Enter a 6-digit pincode',
      line1: 'Add the flat, house and street',
      city: 'Use letters only',
    })
  })
})

describe('toAddress', () => {
  it('trims the text and formats the phone like the saved address', () => {
    const address = toAddress({ ...goodForm, name: '  Riya Sharma ', phone: '91234 56780' })
    expect(address).toEqual({
      label: 'Other',
      name: 'Riya Sharma',
      phone: '+91 91234 56780',
      line1: '12 Lake View, 5th Cross',
      line2: '',
      city: 'Bengaluru',
      state: '',
      pincode: '560034',
    })
  })
})

describe('addressLines', () => {
  it('prints every part of a full address', () => {
    expect(addressLines(savedAddress)).toEqual([
      'Flat 402, Sunshine Residency',
      'Baner Road, Baner',
      'Pune, Maharashtra 411045',
    ])
  })

  it('skips the parts a new address leaves empty', () => {
    expect(addressLines(toAddress(goodForm))).toEqual(['12 Lake View, 5th Cross', 'Bengaluru 560034'])
  })
})

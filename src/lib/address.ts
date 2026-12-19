import type { Address } from '../data/types'
import { isValidName, isValidPhone, isValidPincode } from './validators'

// What the shopper types into the new address form
export type AddressForm = {
  name: string
  phone: string // 10 digits
  pincode: string
  line1: string // flat, house, street
  city: string
}

export type AddressField = keyof AddressForm
export type AddressErrors = Partial<Record<AddressField, string>> // only fields with a problem

export const EMPTY_ADDRESS_FORM: AddressForm = { name: '', phone: '', pincode: '', line1: '', city: '' }

// One message per field that needs fixing; an empty object means the form is fine
export function validateAddress(form: AddressForm): AddressErrors {
  const errors: AddressErrors = {}

  if (form.name.trim() === '') errors.name = 'Enter a name'
  else if (form.name.trim().length < 2) errors.name = 'Enter the full name'
  else if (!isValidName(form.name)) errors.name = 'Use letters only'

  if (form.phone.trim() === '') errors.phone = 'Enter a phone number'
  else if (!isValidPhone(form.phone)) errors.phone = 'Enter a 10-digit mobile number'

  if (form.pincode.trim() === '') errors.pincode = 'Enter a pincode'
  else if (!isValidPincode(form.pincode)) errors.pincode = 'Enter a 6-digit pincode'

  if (form.line1.trim() === '') errors.line1 = 'Enter the address'
  else if (form.line1.trim().length < 5) errors.line1 = 'Add the flat, house and street'

  if (form.city.trim() === '') errors.city = 'Enter a city'
  else if (form.city.trim().length < 2) errors.city = 'Enter the full city name'
  else if (!isValidName(form.city)) errors.city = 'Use letters only'

  return errors
}

// Turns a valid form into an address like the saved one.
// "9876543210" is shown as "+91 98765 43210".
export function toAddress(form: AddressForm): Address {
  const phone = form.phone.replace(/ /g, '')
  return {
    label: 'Other',
    name: form.name.trim(),
    phone: `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`,
    line1: form.line1.trim(),
    line2: '',
    city: form.city.trim(),
    state: '', // the short form doesn't ask for it
    pincode: form.pincode.trim(),
  }
}

// The lines to print under the name, skipping parts that are empty:
// ["Flat 402, Sunshine Residency", "Baner Road, Baner", "Pune, Maharashtra 411045"]
export function addressLines(address: Address): string[] {
  const place = [address.city, address.state].filter(Boolean).join(', ')
  return [address.line1, address.line2, `${place} ${address.pincode}`].filter(Boolean)
}

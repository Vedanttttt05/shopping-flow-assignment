// Checks for the payment form. All are pure functions: text in, answer out.

// UPI IDs look like name@bank, e.g. "aarav.mehta@okicici" or "9876543210@ybl".
// Before the @: letters, digits, dots, hyphens, underscores. After it: letters only.
const UPI_PATTERN = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/

export function isValidUpi(id: string): boolean {
  return UPI_PATTERN.test(id.trim())
}

// Keeps only digits (at most 16) and groups them in fours:
// "4111111111111111" -> "4111 1111 1111 1111"
export function formatCardNumber(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 16) // \D means "not a digit"
  const groups = digits.match(/.{1,4}/g) ?? [] // chunks of up to 4; null when empty
  return groups.join(' ')
}

// A complete card number: exactly 16 digits (the spaces from formatCardNumber
// are allowed) that also pass the Luhn checksum, which catches most typos.
export function isValidCardNumber(cardNumber: string): boolean {
  const digits = cardNumber.replace(/ /g, '')
  if (!/^\d{16}$/.test(digits)) return false

  // Luhn: going from the right, double every second digit (subtracting 9
  // if that gives more than 9), add everything up; a valid total ends in 0.
  let total = 0
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i])
    if (i % 2 === 1) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    total += digit
  }
  return total % 10 === 0
}

export type CardType = 'Visa' | 'Mastercard' | 'RuPay' | 'unknown'

// Tells the card network from the first digits. The ranges are simplified
// but cover the common cards: Visa 4, Mastercard 51–55 and 2221–2720,
// RuPay 60, 65, 81, 82 and 508.
export function detectCardType(cardNumber: string): CardType {
  const digits = cardNumber.replace(/\D/g, '')
  const firstTwo = Number(digits.slice(0, 2))
  const firstFour = Number(digits.slice(0, 4))

  if (digits.startsWith('4')) return 'Visa'
  if ((firstTwo >= 51 && firstTwo <= 55) || (firstFour >= 2221 && firstFour <= 2720)) return 'Mastercard'
  if (/^(60|65|81|82|508)/.test(digits)) return 'RuPay'
  return 'unknown'
}

// Keeps only digits (at most 4) and puts the slash in once a third digit is typed:
// "1" -> "1", "12" -> "12", "123" -> "12/3", "1228" -> "12/28".
// Adding the slash only after the 3rd digit means Backspace can delete it:
// adding it after the 2nd ("12" -> "12/") would put it straight back.
export function formatExpiry(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}

// Expiry as "MM/YY". A card works until the end of its expiry month.
// `now` can be passed in so tests can choose the date.
export function isValidExpiry(value: string, now: Date = new Date()): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(value.trim())
  if (!match) return false

  const month = Number(match[1])
  const year = 2000 + Number(match[2])
  if (month < 1 || month > 12) return false

  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1 // getMonth() counts from 0
  return year > currentYear || (year === currentYear && month >= currentMonth)
}

// Exactly three digits
export function isValidCvv(cvv: string): boolean {
  return /^\d{3}$/.test(cvv)
}

// An Indian mobile number: 10 digits starting with 6, 7, 8 or 9.
// Spaces are ignored, so "98765 43210" is fine.
export function isValidPhone(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(phone.replace(/ /g, ''))
}

// An Indian pincode: 6 digits, and the first is never 0
export function isValidPincode(pincode: string): boolean {
  return /^[1-9]\d{5}$/.test(pincode.trim())
}

// Name on the card: starts with a letter, at least 2 characters,
// and only letters, spaces, dots, apostrophes and hyphens ("R. K. D'Souza-Rao")
export function isValidName(name: string): boolean {
  const trimmed = name.trim()
  return trimmed.length >= 2 && /^[a-zA-Z][a-zA-Z .'-]*$/.test(trimmed)
}

import { describe, expect, it } from 'vitest'
import {
  detectCardType,
  formatCardNumber,
  isValidCvv,
  isValidExpiry,
  isValidName,
  isValidUpi,
} from './validators'

// Each loop passes the input as the message, so a failure shows which value broke

describe('isValidUpi', () => {
  it('accepts name@bank IDs', () => {
    for (const id of ['aarav.mehta@okicici', '9876543210@ybl', 'aarav_m-1@paytm', '  aarav@upi  ']) {
      expect(isValidUpi(id), id).toBe(true)
    }
  })

  it('rejects anything else', () => {
    for (const id of ['', 'aarav', 'aarav@', '@okaxis', 'a@ybl', 'aarav mehta@ybl', 'aarav@ok@ybl']) {
      expect(isValidUpi(id), id).toBe(false)
    }
  })
})

describe('formatCardNumber', () => {
  it('groups digits in fours', () => {
    expect(formatCardNumber('4111111111111111')).toBe('4111 1111 1111 1111')
  })

  it('formats a partly typed number without a trailing space', () => {
    expect(formatCardNumber('41111')).toBe('4111 1')
  })

  it('drops anything that is not a digit', () => {
    expect(formatCardNumber('4111-1111 11ab11')).toBe('4111 1111 1111')
  })

  it('stops at 16 digits', () => {
    expect(formatCardNumber('41111111111111119999')).toBe('4111 1111 1111 1111')
  })

  it('returns an empty string for empty input', () => {
    expect(formatCardNumber('')).toBe('')
  })
})

describe('detectCardType', () => {
  it('recognises Visa', () => {
    expect(detectCardType('4111 1111 1111 1111')).toBe('Visa')
  })

  it('recognises both Mastercard ranges', () => {
    for (const number of ['5500 0000 0000 0004', '5100000000000000', '2221000000000009', '2720990000000000']) {
      expect(detectCardType(number), number).toBe('Mastercard')
    }
  })

  it('recognises RuPay', () => {
    for (const number of ['6070 0000 0000 0000', '6521000000000000', '5085000000000000', '8100000000000000']) {
      expect(detectCardType(number), number).toBe('RuPay')
    }
  })

  it('returns unknown for other networks or empty input', () => {
    // American Express, just below the Mastercard 2-series, an unused prefix, nothing typed
    for (const number of ['3782 822463 10005', '2220000000000000', '9999', '']) {
      expect(detectCardType(number), number).toBe('unknown')
    }
  })
})

describe('isValidExpiry', () => {
  const now = new Date(2026, 11, 19) // 19 Dec 2026 (months count from 0)

  it('accepts the current month and later', () => {
    for (const value of ['12/26', '01/27', '06/31']) {
      expect(isValidExpiry(value, now), value).toBe(true)
    }
  })

  it('rejects past months', () => {
    for (const value of ['11/26', '12/25']) {
      expect(isValidExpiry(value, now), value).toBe(false)
    }
  })

  it('rejects months outside 01–12', () => {
    for (const value of ['13/27', '00/27']) {
      expect(isValidExpiry(value, now), value).toBe(false)
    }
  })

  it('rejects the wrong format', () => {
    for (const value of ['', '1/27', '1227', '12-27', '12/2027', 'ab/cd']) {
      expect(isValidExpiry(value, now), value).toBe(false)
    }
  })
})

describe('isValidCvv', () => {
  it('accepts exactly three digits', () => {
    expect(isValidCvv('123')).toBe(true)
  })

  it('rejects anything else', () => {
    for (const value of ['', '12', '1234', '12a', ' 123']) {
      expect(isValidCvv(value), value).toBe(false)
    }
  })
})

describe('isValidName', () => {
  it('accepts real-looking names', () => {
    for (const name of ['Aarav Mehta', "Rhea D'Souza", 'R. K. Sharma', 'Mary-Jane Rao']) {
      expect(isValidName(name), name).toBe(true)
    }
  })

  it('rejects empty, too short or non-letter names', () => {
    for (const name of ['', '   ', 'A', 'J0hn', '..', '-Aarav']) {
      expect(isValidName(name), name).toBe(false)
    }
  })
})

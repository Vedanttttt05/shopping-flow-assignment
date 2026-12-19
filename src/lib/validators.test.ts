import { describe, expect, it } from 'vitest'
import {
  detectCardType,
  formatCardNumber,
  formatExpiry,
  isValidCardNumber,
  isValidCvv,
  isValidExpiry,
  isValidName,
  isValidPhone,
  isValidPincode,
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

describe('isValidCardNumber', () => {
  // Well-known test numbers that pass the Luhn checksum
  const testCards = [
    { number: '4111 1111 1111 1111', network: 'Visa' },
    { number: '5555 5555 5555 4444', network: 'Mastercard' },
    { number: '6522 1111 1111 1119', network: 'RuPay' },
  ]

  it('accepts valid test numbers and detects the right network', () => {
    for (const card of testCards) {
      expect(isValidCardNumber(card.number), card.number).toBe(true)
      expect(detectCardType(card.number), card.number).toBe(card.network)
    }
  })

  it('accepts the number with or without spaces', () => {
    expect(isValidCardNumber('4111111111111111')).toBe(true)
  })

  it('rejects a number whose checksum is wrong', () => {
    // Each is a valid test number with the last digit changed
    for (const number of ['4111 1111 1111 1112', '5555 5555 5555 4443', '6522 1111 1111 1117']) {
      expect(isValidCardNumber(number), number).toBe(false)
    }
  })

  it('rejects numbers that are not exactly 16 digits', () => {
    for (const number of ['', '4111 1111 1111 111', '4111 1111 1111 1111 1', '4111-1111-1111-1111', '4111 1111 1111 111a']) {
      expect(isValidCardNumber(number), number).toBe(false)
    }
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

describe('formatExpiry', () => {
  it('adds the slash once the year starts', () => {
    expect(formatExpiry('1')).toBe('1')
    expect(formatExpiry('12')).toBe('12')
    expect(formatExpiry('123')).toBe('12/3')
    expect(formatExpiry('1228')).toBe('12/28')
  })

  it('lets Backspace remove the slash', () => {
    // Deleting the "3" from "12/3" leaves "12/", which should become "12"
    expect(formatExpiry('12/')).toBe('12')
  })

  it('keeps an already formatted value and drops anything extra', () => {
    expect(formatExpiry('12/28')).toBe('12/28')
    expect(formatExpiry('12/2899')).toBe('12/28')
    expect(formatExpiry('ab1-2')).toBe('12')
  })
})

describe('isValidPhone', () => {
  it('accepts 10-digit mobile numbers, with or without a space', () => {
    for (const phone of ['9876543210', '6000000000', '98765 43210']) {
      expect(isValidPhone(phone), phone).toBe(true)
    }
  })

  it('rejects wrong lengths, letters and numbers not starting 6 to 9', () => {
    for (const phone of ['', '987654321', '98765432100', '5876543210', '0987654321', '98765abcde']) {
      expect(isValidPhone(phone), phone).toBe(false)
    }
  })
})

describe('isValidPincode', () => {
  it('accepts 6 digits not starting with 0', () => {
    for (const pincode of ['411045', '110001', ' 560034 ']) {
      expect(isValidPincode(pincode), pincode).toBe(true)
    }
  })

  it('rejects wrong lengths, a leading 0 and letters', () => {
    for (const pincode of ['', '41104', '4110450', '011045', '41104a']) {
      expect(isValidPincode(pincode), pincode).toBe(false)
    }
  })
})

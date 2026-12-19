import { describe, expect, it } from 'vitest'
import { formatINR, formatShortDate } from './format'

describe('formatINR', () => {
  it('adds the rupee sign and a thousands separator', () => {
    expect(formatINR(1299)).toBe('₹1,299')
    expect(formatINR(12499)).toBe('₹12,499')
  })

  it('uses Indian grouping above a lakh', () => {
    expect(formatINR(123456)).toBe('₹1,23,456')
  })

  it('shows small amounts and zero without decimals', () => {
    expect(formatINR(49)).toBe('₹49')
    expect(formatINR(0)).toBe('₹0')
  })
})

describe('formatShortDate', () => {
  it('shows the day and short month', () => {
    expect(formatShortDate('2026-12-12T23:59:59+05:30')).toBe('12 Dec')
  })

  it('uses India time, not the computer time zone', () => {
    // 8 pm UTC on 12 Dec is already 1:30 am on 13 Dec in India
    expect(formatShortDate('2026-12-12T20:00:00Z')).toBe('13 Dec')
  })
})

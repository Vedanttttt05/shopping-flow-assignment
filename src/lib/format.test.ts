import { describe, expect, it } from 'vitest'
import { formatDate, formatDateTime, formatDay, formatINR, formatShortDate } from './format'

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

describe('formatDate', () => {
  it('adds the year', () => {
    expect(formatDate('2027-12-31T23:59:59+05:30')).toBe('31 Dec 2027')
  })

  it('uses India time across the new year', () => {
    // 7 pm UTC on 31 Dec 2026 is already 1 Jan 2027 in India
    expect(formatDate('2026-12-31T19:00:00Z')).toBe('1 Jan 2027')
  })
})

describe('formatDateTime', () => {
  it('shows the date and a 12-hour time in India', () => {
    expect(formatDateTime('2026-12-19T08:35:00Z')).toBe('19 Dec 2026, 2:05 pm')
  })

  it('moves to the next day in India after 6:30 pm UTC', () => {
    expect(formatDateTime('2026-12-19T18:40:00Z')).toBe('20 Dec 2026, 12:10 am')
  })
})

describe('formatDay', () => {
  it('adds the weekday', () => {
    expect(formatDay('2026-12-22T14:05:00+05:30')).toBe('Tue, 22 Dec')
  })
})
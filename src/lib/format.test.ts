import { describe, expect, it } from 'vitest'
import { formatINR } from './format'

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

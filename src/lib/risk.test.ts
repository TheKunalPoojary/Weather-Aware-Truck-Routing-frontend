import { describe, expect, it } from 'vitest'
import { RISK_COLORS, RISK_LABELS, RISK_LEVELS, formatDuration } from './risk'

describe('risk constants', () => {
  it('has a label and color for every level', () => {
    for (const level of RISK_LEVELS) {
      expect(RISK_LABELS[level]).toBeTruthy()
      expect(RISK_COLORS[level]).toMatch(/^#[0-9a-f]{6}$/)
    }
  })
})

describe('formatDuration', () => {
  it.each([
    [0, '0m'],
    [59 * 60, '59m'],
    [3600, '1h 00m'],
    [3600 * 15 + 7 * 60, '15h 07m'],
  ])('formats %i seconds as %s', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected)
  })
})

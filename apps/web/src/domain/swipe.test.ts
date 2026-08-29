// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Aitor Guerrero

import { describe, expect, it } from 'vitest'

import { swipeOutcome } from './swipe'

describe('swipeOutcome', () => {
  const TH = 80

  it('UI-010: arrastrar a la derecha más allá del umbral → done', () => {
    expect(swipeOutcome(120, TH)).toBe('done')
  })

  it('UI-010: arrastrar a la izquierda más allá del umbral → defer', () => {
    expect(swipeOutcome(-120, TH)).toBe('defer')
  })

  it('UI-010: arrastre corto (cualquier signo) → cancel', () => {
    expect(swipeOutcome(40, TH)).toBe('cancel')
    expect(swipeOutcome(-40, TH)).toBe('cancel')
    expect(swipeOutcome(0, TH)).toBe('cancel')
  })

  it('UI-010: en el umbral exacto cuenta (límite inclusivo)', () => {
    expect(swipeOutcome(TH, TH)).toBe('done')
    expect(swipeOutcome(-TH, TH)).toBe('defer')
  })
})

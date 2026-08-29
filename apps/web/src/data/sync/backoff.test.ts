// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Aitor Guerrero

import { describe, expect, it } from 'vitest'

import { MAX_RETRY_DELAY_MS, retryDelay } from './backoff'

describe('retryDelay — espera antes de reintentar la cola de salida', () => {
  it('SYNC-005: el primer reintento espera, no es inmediato', () => {
    expect(retryDelay(0)).toBeGreaterThan(0)
  })

  it('SYNC-005: cada reintento espera más que el anterior', () => {
    expect(retryDelay(1)).toBeGreaterThan(retryDelay(0))
    expect(retryDelay(2)).toBeGreaterThan(retryDelay(1))
    expect(retryDelay(3)).toBeGreaterThan(retryDelay(2))
  })

  it('SYNC-005: la espera tiene tope: un fallo largo no deja de reintentar ni se va al infinito', () => {
    expect(retryDelay(50)).toBe(MAX_RETRY_DELAY_MS)
    expect(retryDelay(1000)).toBe(MAX_RETRY_DELAY_MS)
  })

  it('SYNC-005: nunca devuelve una espera inválida', () => {
    for (const intento of [0, 1, 5, 20, 100]) {
      expect(Number.isFinite(retryDelay(intento))).toBe(true)
      expect(retryDelay(intento)).toBeLessThanOrEqual(MAX_RETRY_DELAY_MS)
    }
  })
})

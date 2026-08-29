// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Aitor Guerrero

import { describe, expect, it } from 'vitest'

import {
  cadenceLabel,
  isRetirableSuccessor,
  nextOccurrenceDate,
  successorId,
  type Recurrence,
} from './recurrence'
import type { Task } from './task'

function rec(freq: Recurrence['freq'], interval = 1): Recurrence {
  return { freq, interval, anchor: 'completion' }
}

describe('nextOccurrenceDate — cálculo puro de la próxima fecha', () => {
  it('TAR-011: diaria: suma días', () => {
    expect(nextOccurrenceDate('2026-06-15', rec('daily'))).toBe('2026-06-16')
    expect(nextOccurrenceDate('2026-06-15', rec('daily', 3))).toBe('2026-06-18')
  })

  it('TAR-011: semanal: suma 7·N días', () => {
    expect(nextOccurrenceDate('2026-06-15', rec('weekly'))).toBe('2026-06-22')
    expect(nextOccurrenceDate('2026-06-15', rec('weekly', 2))).toBe('2026-06-29')
  })

  it('TAR-011: mensual: suma meses naturales', () => {
    expect(nextOccurrenceDate('2026-01-15', rec('monthly'))).toBe('2026-02-15')
    expect(nextOccurrenceDate('2026-12-15', rec('monthly'))).toBe('2027-01-15')
  })

  it('TAR-011: mensual: recorta al último día cuando el mes destino es más corto', () => {
    expect(nextOccurrenceDate('2026-01-31', rec('monthly'))).toBe('2026-02-28')
    expect(nextOccurrenceDate('2028-01-31', rec('monthly'))).toBe('2028-02-29') // bisiesto
    expect(nextOccurrenceDate('2026-01-31', rec('monthly', 3))).toBe('2026-04-30')
  })

  it('TAR-011: anual: suma años, con recorte del 29-feb en años no bisiestos', () => {
    expect(nextOccurrenceDate('2026-06-15', rec('yearly'))).toBe('2027-06-15')
    expect(nextOccurrenceDate('2028-02-29', rec('yearly'))).toBe('2029-02-28')
  })
})

describe('cadenceLabel — texto de la cadencia', () => {
  it('intervalo 1: singular', () => {
    expect(cadenceLabel(rec('daily'))).toBe('cada día')
    expect(cadenceLabel(rec('weekly'))).toBe('cada semana')
    expect(cadenceLabel(rec('monthly'))).toBe('cada mes')
    expect(cadenceLabel(rec('yearly'))).toBe('cada año')
  })

  it('intervalo > 1: plural con número', () => {
    expect(cadenceLabel(rec('daily', 3))).toBe('cada 3 días')
    expect(cadenceLabel(rec('weekly', 2))).toBe('cada 2 semanas')
    expect(cadenceLabel(rec('monthly', 3))).toBe('cada 3 meses')
    expect(cadenceLabel(rec('yearly', 2))).toBe('cada 2 años')
  })
})

describe('successorId — identidad determinista del sucesor', () => {
  const series = '11111111-1111-1111-1111-111111111111'
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

  it('TAR-012: mismos datos → mismo uuid (dos dispositivos convergen)', () => {
    expect(successorId(series, '2026-07-01')).toBe(successorId(series, '2026-07-01'))
  })

  it('TAR-012: fecha distinta → uuid distinto', () => {
    expect(successorId(series, '2026-07-01')).not.toBe(successorId(series, '2026-08-01'))
  })

  it('TAR-012: serie distinta → uuid distinto', () => {
    const other = '22222222-2222-2222-2222-222222222222'
    expect(successorId(series, '2026-07-01')).not.toBe(successorId(other, '2026-07-01'))
  })

  it('devuelve un uuid con formato válido', () => {
    expect(successorId(series, '2026-07-01')).toMatch(UUID_RE)
  })
})

function successor(overrides: Partial<Task> = {}): Task {
  // Tal y como nace una sucesora: pendiente y con updatedAt === createdAt.
  return {
    id: '00000000-0000-4000-8000-000000000009',
    name: 'Cambiar filtro',
    taskDate: '2026-07-01',
    completedAt: null,
    completedBy: null,
    ownerId: 'user-a',
    nucleusId: null,
    assigneeId: null,
    projectId: null,
    description: null,
    urgencyMargin: null,
    recurrence: { freq: 'monthly', interval: 1, anchor: 'completion' },
    seriesId: 'serie-1',
    createdAt: '2026-06-01T10:00:00.000Z',
    updatedAt: '2026-06-01T10:00:00.000Z',
    ...overrides,
  }
}

describe('isRetirableSuccessor — qué sucesora puede retirar un "deshacer"', () => {
  it('TAR-013: una sucesora recién nacida es retirable', () => {
    expect(isRetirableSuccessor(successor())).toBe(true)
  })

  it('TAR-013: una sucesora ya completada no se retira', () => {
    expect(isRetirableSuccessor(successor({ completedAt: '2026-07-01' }))).toBe(false)
  })

  it('TAR-013: una sucesora que alguien ha tocado no se retira', () => {
    const editada = successor({ updatedAt: '2026-06-02T09:00:00.000Z' })

    expect(isRetirableSuccessor(editada)).toBe(false)
  })
})

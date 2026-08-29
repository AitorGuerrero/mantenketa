// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Aitor Guerrero

import { describe, expect, it } from 'vitest'

import { buildDailySummary, isDueAt, shouldNotifyNow } from './dailySummary'
import type { Task } from './task'

const TODAY = '2026-06-28'

let seq = 0
function makeTask(overrides: Partial<Task> = {}): Task {
  seq += 1
  const stamp = `2026-06-20T10:00:${String(seq).padStart(2, '0')}.000Z`
  return {
    id: `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`,
    name: `Tarea ${String(seq)}`,
    taskDate: null,
    completedAt: null,
    completedBy: null,
    ownerId: null,
    nucleusId: null,
    assigneeId: null,
    projectId: null,
    description: null,
    urgencyMargin: null,
    recurrence: null,
    seriesId: null,
    createdAt: stamp,
    updatedAt: stamp,
    ...overrides,
  }
}

// Tarea urgente hoy: vencida + margen 0
const urgent = (over: Partial<Task> = {}) =>
  makeTask({ taskDate: '2026-06-20', urgencyMargin: 0, ...over })

describe('buildDailySummary', () => {
  it('NOT-007: sin tareas → todo a cero', () => {
    expect(buildDailySummary([], TODAY, null)).toEqual({
      newCount: 0,
      urgentCount: 0,
      pendingCount: 0,
      urgentNames: [],
    })
  })

  it('NOT-007: pendingCount cuenta solo las no completadas', () => {
    const tasks = [makeTask(), makeTask(), makeTask({ completedAt: '2026-06-25' })]
    expect(buildDailySummary(tasks, TODAY, null).pendingCount).toBe(2)
  })

  it('NOT-007: urgentCount usa la regla de urgencia relativa a hoy', () => {
    const tasks = [urgent(), makeTask(), urgent()]
    expect(buildDailySummary(tasks, TODAY, null).urgentCount).toBe(2)
  })

  it('NOT-007: newCount = 0 en el primer aviso (lastSummaryAt null), por muchas tareas que haya', () => {
    expect(buildDailySummary([makeTask(), makeTask()], TODAY, null).newCount).toBe(0)
  })

  it('NOT-007: newCount cuenta solo pendientes creadas estrictamente después del último resumen', () => {
    const last = '2026-06-24T00:00:00.000Z'
    const tasks = [
      makeTask({ createdAt: '2026-06-23T10:00:00.000Z' }), // antes → no
      makeTask({ createdAt: last }), // igual → no (estricto)
      makeTask({ createdAt: '2026-06-25T10:00:00.000Z' }), // después → sí
      makeTask({ createdAt: '2026-06-26T10:00:00.000Z', completedAt: '2026-06-27' }), // nueva pero hecha → no
    ]
    expect(buildDailySummary(tasks, TODAY, last).newCount).toBe(1)
  })

  it('NOT-008: urgentNames: solo urgentes, máximo 3', () => {
    const tasks = [
      urgent({ name: 'A' }),
      urgent({ name: 'B' }),
      urgent({ name: 'C' }),
      urgent({ name: 'D' }),
      makeTask({ name: 'normal' }),
    ]
    const s = buildDailySummary(tasks, TODAY, null)
    expect(s.urgentCount).toBe(4)
    expect(s.urgentNames).toEqual(['A', 'B', 'C'])
  })
})

describe('shouldNotifyNow', () => {
  // new Date(año, mesIndex, día, hora, min) → hora LOCAL, determinista en cualquier TZ
  const at = (h: number, m: number) => new Date(2026, 5, 28, h, m)

  it('NOT-005: antes de la hora → false', () => {
    expect(shouldNotifyNow(at(7, 59), '08:00', null)).toBe(false)
  })

  it('NOT-005: justo a la hora → true', () => {
    expect(shouldNotifyNow(at(8, 0), '08:00', null)).toBe(true)
  })

  it('NOT-005: después de la hora → true', () => {
    expect(shouldNotifyNow(at(9, 30), '08:00', null)).toBe(true)
  })

  it('NOT-006: ya avisado hoy → false aunque sea más tarde', () => {
    expect(shouldNotifyNow(at(9, 30), '08:00', '2026-06-28')).toBe(false)
  })

  it('NOT-006: avisado ayer → true hoy si pasó la hora', () => {
    expect(shouldNotifyNow(at(9, 30), '08:00', '2026-06-27')).toBe(true)
  })

  it('NOT-004: hora mal formada → usa 08:00 por defecto', () => {
    expect(shouldNotifyNow(at(7, 30), '', null)).toBe(false)
    expect(shouldNotifyNow(at(8, 30), 'xx:yy', null)).toBe(true)
  })
})

describe('isDueAt — a quién le toca el aviso, en su propia zona horaria', () => {
  // Mismo instante, husos distintos: es lo que el Worker tiene que distinguir.
  const seisUtcDeJulio = new Date('2026-07-01T06:00:00.000Z')

  it('NOT-005: toca cuando en su zona ya es la hora', () => {
    // 06:00 UTC son las 08:00 en Madrid (verano)
    expect(isDueAt(seisUtcDeJulio, '08:00', 'Europe/Madrid', null)).toBe(true)
  })

  it('NOT-005: en el mismo instante, otro huso todavía no', () => {
    // 06:00 UTC son las 02:00 en Nueva York
    expect(isDueAt(seisUtcDeJulio, '08:00', 'America/New_York', null)).toBe(false)
  })

  it('NOT-005: el horario de verano no descoloca la hora local', () => {
    // En invierno, esas mismas 06:00 UTC son las 07:00 en Madrid: aún no toca
    const seisUtcDeEnero = new Date('2026-01-15T06:00:00.000Z')
    expect(isDueAt(seisUtcDeEnero, '08:00', 'Europe/Madrid', null)).toBe(false)
    // y a las 07:00 UTC sí
    expect(isDueAt(new Date('2026-01-15T07:00:00.000Z'), '08:00', 'Europe/Madrid', null)).toBe(
      true,
    )
  })

  it('NOT-006: si ya se avisó ese día en su zona, no vuelve a tocar', () => {
    expect(isDueAt(seisUtcDeJulio, '08:00', 'Europe/Madrid', '2026-07-01')).toBe(false)
  })

  it('NOT-006: al día siguiente vuelve a tocar', () => {
    expect(isDueAt(seisUtcDeJulio, '08:00', 'Europe/Madrid', '2026-06-30')).toBe(true)
  })

  it('NOT-005: una zona horaria inválida no deja al dispositivo sin aviso', () => {
    // Peor avisar a una hora rara que no avisar nunca: el fallo es visible.
    expect(isDueAt(seisUtcDeJulio, '06:00', 'Marte/Olympus', null)).toBe(true)
  })
})

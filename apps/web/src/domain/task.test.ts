// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Aitor Guerrero

import { describe, expect, it } from 'vitest'

import { parseNewTask, ValidationError } from './task'

describe('parseNewTask — validación de creación', () => {
  it('TAR-001: rechaza un nombre vacío', () => {
    expect(() => parseNewTask({ name: '', taskDate: '2026-06-15' })).toThrow(
      'El nombre es obligatorio',
    )
  })

  it('TAR-001: rechaza un nombre de solo espacios', () => {
    expect(() => parseNewTask({ name: '   ', taskDate: '2026-06-15' })).toThrow(
      'El nombre es obligatorio',
    )
  })

  it('TAR-002: acepta la falta de fecha: la tarea es "para hacer ya"', () => {
    const parsed = parseNewTask({ name: 'Cambiar filtro' })

    expect(parsed).toEqual({ name: 'Cambiar filtro', taskDate: null, nucleusId: null, assigneeId: null, projectId: null, description: null, urgencyMargin: null, recurrence: null })
  })

  it('TAR-002: normaliza una fecha vacía a null', () => {
    const parsed = parseNewTask({ name: 'Cambiar filtro', taskDate: '' })

    expect(parsed).toEqual({ name: 'Cambiar filtro', taskDate: null, nucleusId: null, assigneeId: null, projectId: null, description: null, urgencyMargin: null, recurrence: null })
  })

  it('TAR-002: rechaza una fecha con formato no válido', () => {
    expect(() =>
      parseNewTask({ name: 'Cambiar filtro', taskDate: 'mañana' }),
    ).toThrow('La fecha no es válida')
  })

  it('TAR-001: acepta una entrada válida y recorta el nombre', () => {
    const parsed = parseNewTask({ name: '  Cambiar filtro  ', taskDate: '2026-06-15' })

    expect(parsed).toEqual({ name: 'Cambiar filtro', taskDate: '2026-06-15', nucleusId: null, assigneeId: null, projectId: null, description: null, urgencyMargin: null, recurrence: null })
  })

  it('TAR-003: sin descripción (ausente) → null', () => {
    expect(parseNewTask({ name: 'Tarea' }).description).toBeNull()
  })

  it('TAR-003: descripción de solo espacios → null', () => {
    expect(parseNewTask({ name: 'Tarea', description: '   \n  ' }).description).toBeNull()
  })

  it('TAR-003: recorta los espacios alrededor pero conserva los saltos internos', () => {
    const parsed = parseNewTask({
      name: 'Tarea',
      description: '  Filtro HEPA\nel del armario  ',
    })

    expect(parsed.description).toBe('Filtro HEPA\nel del armario')
  })

  it('TAR-016: sin margen de urgencia (ausente) → null: nunca urgente', () => {
    expect(parseNewTask({ name: 'Tarea' }).urgencyMargin).toBeNull()
  })

  it('TAR-016: margen vacío → null', () => {
    expect(parseNewTask({ name: 'Tarea', urgencyMargin: '' }).urgencyMargin).toBeNull()
  })

  it('TAR-016: margen 0 → 0 ("urgente ya mismo" / al vencer)', () => {
    expect(parseNewTask({ name: 'Tarea', urgencyMargin: 0 }).urgencyMargin).toBe(0)
  })

  it('TAR-016: margen numérico en string → entero', () => {
    expect(parseNewTask({ name: 'Tarea', urgencyMargin: '3' }).urgencyMargin).toBe(3)
  })

  it('TAR-016: rechaza un margen negativo', () => {
    expect(() => parseNewTask({ name: 'Tarea', urgencyMargin: -1 })).toThrow()
  })

  it('TAR-016: rechaza un margen no numérico en vez de tratarlo como sin margen', () => {
    expect(() => parseNewTask({ name: 'Tarea', urgencyMargin: 'abc' })).toThrow(
      ValidationError,
    )
    // el mensaje llega al usuario: nunca el texto por defecto del validador
    expect(() => parseNewTask({ name: 'Tarea', urgencyMargin: 'abc' })).toThrow(
      /margen de urgencia/,
    )
  })

  it('TAR-016: rechaza un margen con decimales', () => {
    expect(() => parseNewTask({ name: 'Tarea', urgencyMargin: 1.5 })).toThrow(
      ValidationError,
    )
  })

  it('TAR-004: sin grupo (ausente) → nucleusId null: la tarea es personal', () => {
    expect(parseNewTask({ name: 'Tarea' }).nucleusId).toBeNull()
  })

  it('TAR-004: con grupo elegido → conserva ese nucleusId', () => {
    const groupId = '11111111-1111-1111-1111-111111111111'
    expect(parseNewTask({ name: 'Tarea', nucleusId: groupId }).nucleusId).toBe(groupId)
  })
})

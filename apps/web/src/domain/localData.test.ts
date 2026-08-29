// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Aitor Guerrero

import { describe, expect, it } from 'vitest'

import { META } from '../notifications/keys'

import { survivesSignOut } from './localData'

describe('survivesSignOut — qué queda en el dispositivo al cerrar sesión', () => {
  it('AUT-005: las preferencias del aviso diario sobreviven', () => {
    expect(survivesSignOut(META.enabled)).toBe(true)
    expect(survivesSignOut(META.time)).toBe(true)
    expect(survivesSignOut(META.lastSummaryAt)).toBe(true)
    expect(survivesSignOut(META.lastNotifiedDay)).toBe(true)
  })

  it('AUT-005: la sesión no sobrevive', () => {
    expect(survivesSignOut('session')).toBe(false)
  })

  it('AUT-005: las cachés de lo que vive en el servidor no sobreviven', () => {
    expect(survivesSignOut('groups')).toBe(false)
    expect(survivesSignOut('projects')).toBe(false)
  })

  it('AUT-005: una clave desconocida no sobrevive (lista blanca)', () => {
    expect(survivesSignOut('loQueSeaQueAñadamosMañana')).toBe(false)
  })
})

// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Aitor Guerrero

import { describe, expect, it } from 'vitest'

import { missingPushConditions } from './pushConditions'

describe('missingPushConditions — qué falta para que el aviso llegue con garantía', () => {
  it('NOT-011: con sesión y en un sistema sin exigencias, no falta nada', () => {
    expect(missingPushConditions({ signedIn: true, isApple: false, isInstalled: false })).toEqual([])
  })

  it('NOT-011: sin sesión falta la sesión', () => {
    expect(missingPushConditions({ signedIn: false, isApple: false, isInstalled: false })).toEqual([
      'session',
    ])
  })

  it('NOT-011: en iPhone o iPad sin instalar falta la instalación', () => {
    expect(missingPushConditions({ signedIn: true, isApple: true, isInstalled: false })).toEqual([
      'homeScreen',
    ])
  })

  it('NOT-011: en iPhone o iPad ya instalado no falta nada', () => {
    expect(missingPushConditions({ signedIn: true, isApple: true, isInstalled: true })).toEqual([])
  })

  it('NOT-003: pueden faltar las dos, y se dicen las dos', () => {
    expect(missingPushConditions({ signedIn: false, isApple: true, isInstalled: false })).toEqual([
      'session',
      'homeScreen',
    ])
  })
})

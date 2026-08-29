// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Aitor Guerrero

/**
 * Condiciones para que el aviso diario llegue con garantía (NOT-011), y qué
 * falta cuando no se cumplen (NOT-003).
 *
 * - `session`: sin sesión no hay a quién asociar la suscripción, así que el
 *   servidor no puede despertar al dispositivo.
 * - `homeScreen`: en iPhone y iPad el sistema solo entrega avisos a las apps
 *   añadidas a la pantalla de inicio.
 */
export type PushCondition = 'session' | 'homeScreen'

export interface PushEnvironment {
  signedIn: boolean
  /** iPhone o iPad, donde la instalación es obligatoria. */
  isApple: boolean
  /** La app se está usando como aplicación instalada, no en una pestaña. */
  isInstalled: boolean
}

/** Devuelve las condiciones que faltan, en orden de lo que el usuario debe hacer antes. */
export function missingPushConditions(env: PushEnvironment): PushCondition[] {
  const faltan: PushCondition[] = []
  if (!env.signedIn) faltan.push('session')
  if (env.isApple && !env.isInstalled) faltan.push('homeScreen')
  return faltan
}

// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Aitor Guerrero

import { META } from '../notifications/keys'

/**
 * Qué sobrevive en el almacén `meta` a un cierre de sesión (AUT-005): solo las
 * preferencias de este dispositivo, que nunca salieron de él. Todo lo demás
 * —la sesión, las cachés de lo que vive en el servidor y cualquier clave que se
 * añada en el futuro— se borra.
 *
 * La lista es blanca a propósito: olvidarse de añadir una clave nueva hace que
 * se borre de más, no que queden datos del servidor en un dispositivo del que
 * el usuario ya se ha ido.
 */
const DEVICE_LOCAL_KEYS: ReadonlySet<string> = new Set(Object.values(META))

export function survivesSignOut(key: string): boolean {
  return DEVICE_LOCAL_KEYS.has(key)
}

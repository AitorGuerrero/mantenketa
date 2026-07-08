// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Aitor Guerrero

export type SwipeOutcome = 'done' | 'defer' | 'cancel'

/**
 * Decide la acción según el desplazamiento horizontal `dx` (px; derecha = +) y
 * un `threshold` positivo. Límite inclusivo. Pura.
 */
export function swipeOutcome(dx: number, threshold: number): SwipeOutcome {
  if (dx >= threshold) return 'done'
  if (dx <= -threshold) return 'defer'
  return 'cancel'
}

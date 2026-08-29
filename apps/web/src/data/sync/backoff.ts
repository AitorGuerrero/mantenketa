// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Aitor Guerrero

/**
 * Espera entre reintentos de la cola de salida (SYNC-005). Exponencial desde 5
 * segundos, doblando, con tope de 5 minutos. Pura: el motor le pasa el número
 * de intentos fallidos consecutivos.
 *
 * No hay límite de intentos a propósito. Rendirse dejaría el cambio en la cola
 * sin que nadie vuelva a intentarlo, que es exactamente el fallo que esto
 * corrige; con el tope, insistir cada cinco minutos no molesta a nadie.
 */
const BASE_RETRY_DELAY_MS = 5_000
export const MAX_RETRY_DELAY_MS = 5 * 60_000

export function retryDelay(failedAttempts: number): number {
  const espera = BASE_RETRY_DELAY_MS * 2 ** Math.max(0, failedAttempts)
  return Math.min(espera, MAX_RETRY_DELAY_MS)
}

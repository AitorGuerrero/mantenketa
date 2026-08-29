// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Aitor Guerrero

import { DEFAULT_TIME } from '../notifications/keys'

import { isUrgent } from './urgency'
import { isDone, type Task } from './task'

/**
 * Resumen diario de tareas (feature 016). Lógica pura y derivada, reutilizada por
 * el service worker (que la calcula sobre las tareas locales). No se almacena.
 */
export interface DailySummary {
  /** Pendientes creadas después del último resumen mostrado. */
  newCount: number
  /** Pendientes urgentes (regla de urgencia relativa a hoy). */
  urgentCount: number
  /** Total de pendientes (no completadas). */
  pendingCount: number
  /** Hasta 3 nombres de tareas urgentes, para el cuerpo del aviso. */
  urgentNames: string[]
}

const MAX_NAMES = 3

/**
 * Calcula el resumen. `today` (YYYY-MM-DD local) y `lastSummaryAt` (ISO del último
 * aviso, o null si nunca) se inyectan para ser determinista y testeable.
 * "Nuevas" = pendientes con createdAt > lastSummaryAt (comparación de ISO). En el
 * primer aviso (lastSummaryAt null) newCount es 0 (no marcar todo como nuevo).
 */
export function buildDailySummary(
  tasks: readonly Task[],
  today: string,
  lastSummaryAt: string | null,
): DailySummary {
  const outstanding = tasks.filter((t) => !isDone(t))
  const urgent = outstanding.filter((t) => isUrgent(t, today))
  const newCount =
    lastSummaryAt === null
      ? 0
      : outstanding.filter((t) => t.createdAt > lastSummaryAt).length
  return {
    newCount,
    urgentCount: urgent.length,
    pendingCount: outstanding.length,
    urgentNames: urgent.slice(0, MAX_NAMES).map((t) => t.name),
  }
}

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/

/** Normaliza "HH:MM"; si no es válida, usa la hora por defecto (08:00). */
function normalizeTime(time: string): string {
  return TIME_RE.test(time) ? time : DEFAULT_TIME
}

function localDayOf(d: Date): string {
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${String(d.getFullYear())}-${month}-${day}`
}

function clockHHMM(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/**
 * Día y hora que marca el reloj de `timeZone` en el instante `now`. Una zona
 * horaria inválida cae a UTC: preferimos avisar a una hora rara —fallo visible y
 * corregible— a dejar a un dispositivo sin aviso para siempre.
 */
function wallClockIn(now: Date, timeZone: string): { day: string; hhmm: string } {
  let partes
  try {
    partes = new Intl.DateTimeFormat('sv-SE', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(now)
  } catch {
    partes = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(now)
  }
  // 'sv-SE' formatea como "2026-07-01 08:00": ya es ISO por la cara
  const [day = '', hhmm = ''] = partes.split(' ')
  return { day, hhmm }
}

/**
 * ¿Le toca el aviso a un dispositivo de zona horaria `timeZone`? Solo si aún no
 * se avisó ese día **en su zona** (NOT-006) y su reloj ya alcanzó la hora
 * elegida, que es una cota inferior (NOT-005). Pura: el instante se inyecta.
 *
 * La regla vive aquí una sola vez porque la usan los dos lados: el dispositivo
 * para decidir por sí mismo, y el servidor para decidir a quién despierta.
 */
export function isDueAt(
  now: Date,
  configuredTime: string,
  timeZone: string,
  lastNotifiedDay: string | null,
): boolean {
  const { day, hhmm } = wallClockIn(now, timeZone)
  if (day === lastNotifiedDay) return false
  return hhmm >= normalizeTime(configuredTime)
}

/**
 * Lo mismo, con la zona horaria del propio dispositivo (feature 016). `now` se
 * inyecta como Date local para ser determinista.
 */
export function shouldNotifyNow(
  now: Date,
  configuredTime: string,
  lastNotifiedDay: string | null,
): boolean {
  if (localDayOf(now) === lastNotifiedDay) return false
  return clockHHMM(now) >= normalizeTime(configuredTime)
}

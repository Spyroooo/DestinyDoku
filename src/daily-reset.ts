const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS
const RESET_OFFSET_MS = 17 * HOUR_MS

/** Label each challenge with the UTC date on which its 17:00 reset starts. */
export function dailyDate(now = Date.now()): string {
  return new Date(now - RESET_OFFSET_MS).toISOString().slice(0, 10)
}

export function nextDailyReset(day: string): number {
  const start = Date.parse(`${day}T00:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(start) ||
      new Date(start).toISOString().slice(0, 10) !== day) {
    throw new Error('Invalid daily date')
  }
  return start + DAY_MS + RESET_OFFSET_MS
}

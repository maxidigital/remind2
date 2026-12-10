// Preferencias de la sesión de respiración: se recuerdan en este dispositivo
// para no tener que elegirlas cada vez.

export type Pace = 'slow' | 'medium' | 'fast'

export interface BreathworkPrefs {
  rounds: number
  breaths: number
  pace: Pace
}

export const ROUNDS_RANGE = { min: 1, max: 10, step: 1 }
export const BREATHS_RANGE = { min: 5, max: 60, step: 5 }

// Duración de cada inhalación y de cada exhalación.
export const PACE_MS: Record<Pace, number> = { slow: 2500, medium: 1600, fast: 1000 }

const STORAGE_KEY = 're.mind2.breathwork.prefs'
const DEFAULTS: BreathworkPrefs = { rounds: 1, breaths: 10, pace: 'medium' }

function inRange(value: unknown, { min, max, step }: typeof ROUNDS_RANGE, fallback: number): number {
  return typeof value === 'number' && value >= min && value <= max && (value - min) % step === 0 ? value : fallback
}

export function loadPrefs(): BreathworkPrefs {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    return {
      rounds: inRange(stored.rounds, ROUNDS_RANGE, DEFAULTS.rounds),
      breaths: inRange(stored.breaths, BREATHS_RANGE, DEFAULTS.breaths),
      pace: stored.pace in PACE_MS ? stored.pace : DEFAULTS.pace,
    }
  } catch {
    return DEFAULTS
  }
}

export function savePrefs(prefs: BreathworkPrefs): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
}

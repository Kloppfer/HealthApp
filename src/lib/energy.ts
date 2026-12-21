import type { Sex } from './nutrients'

export interface ProfileData {
  sex: Sex
  birthYear: number
  heightCm: number
  weightKg: number
  /** Physical activity level without explicit workouts (1.2 = sitting, 1.4 = office, 1.6 = standing work, 1.8 = physical work). */
  pal: number
  /** Optional daily calorie adjustment, e.g. -500 to lose weight. */
  goalOffsetKcal: number
}

export const DEFAULT_PROFILE: ProfileData = {
  sex: 'male',
  birthYear: 1990,
  heightCm: 180,
  weightKg: 80,
  pal: 1.4,
  goalOffsetKcal: 0,
}

/** Basal metabolic rate by Mifflin-St Jeor. */
export function bmr(p: ProfileData, year = new Date().getFullYear()): number {
  const age = year - p.birthYear
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * age
  return Math.round(p.sex === 'male' ? base + 5 : base - 161)
}

/** Daily energy need without logged workouts, including the goal offset. */
export function dailyTargetKcal(p: ProfileData): number {
  return Math.round(bmr(p) * p.pal + p.goalOffsetKcal)
}

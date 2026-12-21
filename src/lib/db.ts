import Dexie, { type EntityTable } from 'dexie'
import type { Nutrients } from './nutrients'
import type { ProfileData } from './energy'

/**
 * Every user-created record carries `id` (UUID), `updatedAt` (ms) and `deleted`
 * so that devices can later be synchronised by merging on `updatedAt`.
 */
export interface SyncFields { id: string; updatedAt: number; deleted?: boolean }

/** A food. Bundled reference foods (source 'bls', 'off') are not synced; custom ones are. */
export interface Food extends SyncFields {
  name: string
  source: 'bls' | 'off' | 'custom'
  /** Original key in the source database, e.g. BLS code or barcode. */
  sourceKey?: string
  category?: string
  /** Nutrients per 100 g (or 100 ml). */
  per100: Nutrients
  /** Common portions, e.g. { label: '1 Stück', grams: 120 }. */
  portions?: { label: string; grams: number }[]
}

export interface RecipeIngredient { foodId: string; grams: number; note?: string }

export interface Recipe extends SyncFields {
  name: string
  source: 'builtin' | 'custom'
  servings: number
  ingredients: RecipeIngredient[]
  instructions?: string
  tags?: string[]
  /** Where a built-in recipe comes from, with licence note. */
  sourceUrl?: string
  attribution?: string
}

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export interface DiaryEntry extends SyncFields {
  date: string // YYYY-MM-DD (local)
  meal: Meal
  kind: 'food' | 'recipe'
  refId: string
  /** grams for foods, servings for recipes */
  amount: number
  /** Snapshot of the name so entries survive edits to the food. */
  name: string
}

export interface WeightEntry extends SyncFields { date: string; kg: number }

export interface Activity extends SyncFields {
  date: string
  name: string
  minutes: number
  kcal: number
}

export interface Profile extends SyncFields, ProfileData {}

export const db = new Dexie('healthapp') as Dexie & {
  foods: EntityTable<Food, 'id'>
  recipes: EntityTable<Recipe, 'id'>
  diary: EntityTable<DiaryEntry, 'id'>
  weights: EntityTable<WeightEntry, 'id'>
  activities: EntityTable<Activity, 'id'>
  profile: EntityTable<Profile, 'id'>
  meta: EntityTable<{ key: string; value: unknown }, 'key'>
}

db.version(1).stores({
  foods: 'id, name, source, sourceKey, updatedAt',
  recipes: 'id, name, source, updatedAt',
  diary: 'id, date, updatedAt',
  weights: 'id, date, updatedAt',
  activities: 'id, date, updatedAt',
  profile: 'id, updatedAt',
  meta: 'key',
})

export const newId = () => crypto.randomUUID()

export function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

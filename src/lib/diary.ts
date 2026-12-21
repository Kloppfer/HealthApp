import { db, type DiaryEntry, type Food, type Recipe } from './db'
import { addNutrients, type Nutrients } from './nutrients'

export const MEALS: { key: DiaryEntry['meal']; label: string }[] = [
  { key: 'breakfast', label: 'Frühstück' },
  { key: 'lunch', label: 'Mittagessen' },
  { key: 'dinner', label: 'Abendessen' },
  { key: 'snack', label: 'Snacks' },
]

/** Nutrients of a recipe for one serving. Missing foods are skipped. */
export async function recipeNutrientsPerServing(recipe: Recipe): Promise<Nutrients> {
  const foods = await db.foods.bulkGet(recipe.ingredients.map((i) => i.foodId))
  let total: Nutrients = {}
  recipe.ingredients.forEach((ing, idx) => {
    const f = foods[idx]
    if (f) total = addNutrients(total, f.per100, ing.grams / 100)
  })
  return scale(total, 1 / Math.max(1, recipe.servings))
}

export function recipeGramsPerServing(recipe: Recipe): number {
  return recipe.ingredients.reduce((s, i) => s + i.grams, 0) / Math.max(1, recipe.servings)
}

export function scale(n: Nutrients, f: number): Nutrients {
  return addNutrients({}, n, f)
}

export async function entryNutrients(e: DiaryEntry): Promise<Nutrients> {
  if (e.kind === 'food') {
    const f: Food | undefined = await db.foods.get(e.refId)
    return f ? scale(f.per100, e.amount / 100) : {}
  }
  const r = await db.recipes.get(e.refId)
  return r ? scale(await recipeNutrientsPerServing(r), e.amount) : {}
}

export interface DayEntry { entry: DiaryEntry; nutrients: Nutrients }

export async function loadDay(date: string): Promise<{ entries: DayEntry[]; total: Nutrients }> {
  const raw = (await db.diary.where('date').equals(date).toArray()).filter((e) => !e.deleted)
  raw.sort((a, b) => a.updatedAt - b.updatedAt)
  const entries = await Promise.all(raw.map(async (entry) => ({ entry, nutrients: await entryNutrients(entry) })))
  const total = entries.reduce<Nutrients>((t, e) => addNutrients(t, e.nutrients), {})
  return { entries, total }
}

export async function deleteEntry(id: string) {
  await db.diary.update(id, { deleted: true, updatedAt: Date.now() })
}

export function shiftDate(date: string, days: number): string {
  const d = new Date(date + 'T12:00:00')
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function formatAmount(e: DiaryEntry): string {
  return e.kind === 'food' ? `${Math.round(e.amount)} g` : `${e.amount.toLocaleString('de-DE')} Port.`
}

export function fmt(v: number | undefined): string {
  if (v === undefined) return '–'
  return v >= 10 ? Math.round(v).toLocaleString('de-DE') : v.toLocaleString('de-DE', { maximumFractionDigits: 2 })
}

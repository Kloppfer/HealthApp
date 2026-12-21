import { db, type Food } from './db'
import type { NutrientKey, Nutrients } from './nutrients'

// Open Food Facts stores nutriments per 100 g in grams (or kcal); factor converts to our unit.
const MAP: [string, NutrientKey, number][] = [
  ['energy-kcal_100g', 'kcal', 1], ['proteins_100g', 'protein', 1], ['fat_100g', 'fat', 1],
  ['saturated-fat_100g', 'satFat', 1], ['carbohydrates_100g', 'carbs', 1], ['sugars_100g', 'sugar', 1],
  ['fiber_100g', 'fiber', 1], ['salt_100g', 'salt', 1], ['sodium_100g', 'sodium', 1000],
  ['omega-3-fat_100g', 'omega3', 1], ['vitamin-a_100g', 'vitA', 1e6], ['vitamin-d_100g', 'vitD', 1e6],
  ['vitamin-e_100g', 'vitE', 1000], ['vitamin-k_100g', 'vitK', 1e6], ['vitamin-c_100g', 'vitC', 1000],
  ['vitamin-b1_100g', 'vitB1', 1000], ['vitamin-b2_100g', 'vitB2', 1000], ['vitamin-pp_100g', 'niacin', 1000],
  ['vitamin-b6_100g', 'vitB6', 1000], ['vitamin-b9_100g', 'folate', 1e6], ['vitamin-b12_100g', 'vitB12', 1e6],
  ['calcium_100g', 'calcium', 1000], ['magnesium_100g', 'magnesium', 1000], ['iron_100g', 'iron', 1000],
  ['zinc_100g', 'zinc', 1000], ['iodine_100g', 'iodine', 1e6], ['potassium_100g', 'potassium', 1000],
]

/** Looks up a barcode locally first, then on Open Food Facts (needs internet). */
export async function lookupBarcode(code: string): Promise<Food | null> {
  const id = `off:${code}`
  const local = await db.foods.get(id)
  if (local) return local
  const res = await fetch(
    `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}?fields=product_name,product_name_de,brands,nutriments,serving_quantity,serving_size`,
  )
  if (!res.ok) return null
  const data = await res.json()
  if (data.status !== 1 || !data.product) return null
  const p = data.product
  const per100: Nutrients = {}
  for (const [field, key, factor] of MAP) {
    const v = Number(p.nutriments?.[field])
    if (Number.isFinite(v)) per100[key] = v * factor
  }
  if (per100.kcal === undefined && Number.isFinite(Number(p.nutriments?.['energy_100g']))) {
    per100.kcal = Number(p.nutriments['energy_100g']) / 4.184
  }
  const name = [p.product_name_de || p.product_name || 'Unbekanntes Produkt', p.brands?.split(',')[0]].filter(Boolean).join(' – ')
  const serving = Number(p.serving_quantity)
  const food: Food = {
    id, name, source: 'off', sourceKey: code, category: 'Produkt (Open Food Facts)', per100,
    portions: Number.isFinite(serving) && serving > 0 ? [{ label: `1 Portion (${p.serving_size ?? serving + ' g'})`, grams: serving }] : undefined,
    updatedAt: Date.now(),
  }
  await db.foods.put(food)
  return food
}

export const canScan = () => 'BarcodeDetector' in window

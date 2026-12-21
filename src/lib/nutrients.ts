// Nutrient catalogue and approximate daily reference values for adults.
// Reference values follow the D-A-CH / DGE reference values (rounded) and are
// meant as orientation, not as medical advice.

export type NutrientKey =
  | 'kcal' | 'protein' | 'fat' | 'carbs' | 'sugar' | 'fiber' | 'satFat' | 'salt'
  | 'vitA' | 'vitD' | 'vitE' | 'vitK' | 'vitC' | 'vitB1' | 'vitB2' | 'niacin'
  | 'vitB6' | 'folate' | 'vitB12' | 'calcium' | 'magnesium' | 'iron' | 'zinc'
  | 'iodine' | 'potassium' | 'sodium' | 'omega3' | 'water'

export type Nutrients = Partial<Record<NutrientKey, number>>

export interface NutrientInfo {
  key: NutrientKey
  label: string
  unit: 'kcal' | 'g' | 'mg' | 'µg'
  group: 'energy' | 'macro' | 'vitamin' | 'mineral'
}

export const NUTRIENTS: NutrientInfo[] = [
  { key: 'kcal', label: 'Energie', unit: 'kcal', group: 'energy' },
  { key: 'protein', label: 'Eiweiß', unit: 'g', group: 'macro' },
  { key: 'fat', label: 'Fett', unit: 'g', group: 'macro' },
  { key: 'satFat', label: 'davon gesättigt', unit: 'g', group: 'macro' },
  { key: 'carbs', label: 'Kohlenhydrate', unit: 'g', group: 'macro' },
  { key: 'sugar', label: 'davon Zucker', unit: 'g', group: 'macro' },
  { key: 'fiber', label: 'Ballaststoffe', unit: 'g', group: 'macro' },
  { key: 'salt', label: 'Salz', unit: 'g', group: 'macro' },
  { key: 'omega3', label: 'Omega-3-Fettsäuren', unit: 'g', group: 'macro' },
  { key: 'water', label: 'Wasser', unit: 'g', group: 'macro' },
  { key: 'vitA', label: 'Vitamin A', unit: 'µg', group: 'vitamin' },
  { key: 'vitD', label: 'Vitamin D', unit: 'µg', group: 'vitamin' },
  { key: 'vitE', label: 'Vitamin E', unit: 'mg', group: 'vitamin' },
  { key: 'vitK', label: 'Vitamin K', unit: 'µg', group: 'vitamin' },
  { key: 'vitC', label: 'Vitamin C', unit: 'mg', group: 'vitamin' },
  { key: 'vitB1', label: 'Vitamin B1', unit: 'mg', group: 'vitamin' },
  { key: 'vitB2', label: 'Vitamin B2', unit: 'mg', group: 'vitamin' },
  { key: 'niacin', label: 'Niacin', unit: 'mg', group: 'vitamin' },
  { key: 'vitB6', label: 'Vitamin B6', unit: 'mg', group: 'vitamin' },
  { key: 'folate', label: 'Folat', unit: 'µg', group: 'vitamin' },
  { key: 'vitB12', label: 'Vitamin B12', unit: 'µg', group: 'vitamin' },
  { key: 'calcium', label: 'Calcium', unit: 'mg', group: 'mineral' },
  { key: 'magnesium', label: 'Magnesium', unit: 'mg', group: 'mineral' },
  { key: 'iron', label: 'Eisen', unit: 'mg', group: 'mineral' },
  { key: 'zinc', label: 'Zink', unit: 'mg', group: 'mineral' },
  { key: 'iodine', label: 'Jod', unit: 'µg', group: 'mineral' },
  { key: 'potassium', label: 'Kalium', unit: 'mg', group: 'mineral' },
  { key: 'sodium', label: 'Natrium', unit: 'mg', group: 'mineral' },
]

export const NUTRIENT_BY_KEY = Object.fromEntries(NUTRIENTS.map((n) => [n.key, n])) as Record<NutrientKey, NutrientInfo>

export type Sex = 'female' | 'male'

/** Daily targets. `max` marks values that should not be exceeded (upper guide). */
export interface Target { value: number; kind: 'min' | 'max' }

export function referenceValues(sex: Sex, weightKg: number, kcal: number): Partial<Record<NutrientKey, Target>> {
  const f = sex === 'female'
  const min = (value: number): Target => ({ value, kind: 'min' })
  const max = (value: number): Target => ({ value, kind: 'max' })
  return {
    kcal: min(kcal),
    protein: min(Math.round(0.8 * weightKg)),
    fat: max(Math.round((kcal * 0.3) / 9)),
    satFat: max(Math.round((kcal * 0.1) / 9)),
    carbs: min(Math.round((kcal * 0.5) / 4)),
    sugar: max(Math.round((kcal * 0.1) / 4)),
    fiber: min(30),
    salt: max(6),
    omega3: min(Math.round(((kcal * 0.005) / 9) * 10) / 10),
    vitA: min(f ? 700 : 850),
    vitD: min(20),
    vitE: min(f ? 12 : 14),
    vitK: min(f ? 60 : 70),
    vitC: min(f ? 95 : 110),
    vitB1: min(f ? 1.0 : 1.2),
    vitB2: min(f ? 1.1 : 1.4),
    niacin: min(f ? 12 : 15),
    vitB6: min(f ? 1.4 : 1.6),
    folate: min(300),
    vitB12: min(4),
    calcium: min(1000),
    magnesium: min(f ? 300 : 350),
    iron: min(f ? 16 : 11),
    zinc: min(f ? 8 : 14),
    iodine: min(200),
    potassium: min(4000),
    sodium: max(2300),
  }
}

export function addNutrients(a: Nutrients, b: Nutrients, factor = 1): Nutrients {
  const out: Nutrients = { ...a }
  for (const [k, v] of Object.entries(b) as [NutrientKey, number][]) {
    if (typeof v === 'number' && !Number.isNaN(v)) out[k] = (out[k] ?? 0) + v * factor
  }
  return out
}

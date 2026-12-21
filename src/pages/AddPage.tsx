import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useDeferredValue, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { db, newId, today, type DiaryEntry, type Food, type Recipe } from '../lib/db'
import { fmt, MEALS, recipeGramsPerServing, recipeNutrientsPerServing, scale } from '../lib/diary'
import type { Nutrients } from '../lib/nutrients'
import { useFoodSearch } from './FoodsPage'
import BarcodeScanner from '../components/BarcodeScanner'
import { lookupBarcode } from '../lib/openFoodFacts'

type Picked = { kind: 'food'; item: Food } | { kind: 'recipe'; item: Recipe }

function useRecipeSearch(query: string) {
  const q = useDeferredValue(query.trim().toLowerCase())
  return useLiveQuery(async () => {
    const words = q.split(/\s+/).filter(Boolean)
    const all = await db.recipes.filter((r) => !r.deleted && words.every((w) => r.name.toLowerCase().includes(w))).limit(60).toArray()
    return all.sort((a, b) => (a.source === b.source ? a.name.localeCompare(b.name) : a.source === 'custom' ? -1 : 1))
  }, [q])
}

/** Recently used foods and recipes for quick re-entry. */
function useRecent() {
  return useLiveQuery(async () => {
    const recent = await db.diary.orderBy('updatedAt').reverse().limit(200).toArray()
    const seen = new Set<string>()
    const out: DiaryEntry[] = []
    for (const e of recent) {
      if (e.deleted || seen.has(e.kind + e.refId)) continue
      seen.add(e.kind + e.refId)
      out.push(e)
      if (out.length >= 15) break
    }
    return out
  })
}

export default function AddPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const date = params.get('date') ?? today()
  const [meal, setMeal] = useState((params.get('meal') as DiaryEntry['meal']) ?? 'snack')
  const [tab, setTab] = useState<'foods' | 'recipes'>('foods')
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<Picked | null>(null)
  const foods = useFoodSearch(tab === 'foods' ? query : '')
  const recipes = useRecipeSearch(tab === 'recipes' ? query : '')
  const recent = useRecent()
  const [scanning, setScanning] = useState(false)
  const [scanMsg, setScanMsg] = useState<string | null>(null)
  const onCode = useCallback(async (code: string) => {
    setScanning(false)
    setScanMsg('Suche Produkt …')
    try {
      const f = await lookupBarcode(code)
      if (f) { setScanMsg(null); setPicked({ kind: 'food', item: f }) }
      else setScanMsg(`Kein Produkt zu ${code} gefunden.`)
    } catch {
      setScanMsg('Keine Internetverbindung, der Barcode kann gerade nicht nachgeschlagen werden.')
    }
  }, [])
  const recipeParam = params.get('recipe')
  useEffect(() => {
    if (recipeParam) db.recipes.get(recipeParam).then((r) => r && setPicked({ kind: 'recipe', item: r }))
  }, [recipeParam])

  const pickRecent = async (e: DiaryEntry) => {
    if (e.kind === 'food') {
      const f = await db.foods.get(e.refId)
      if (f) setPicked({ kind: 'food', item: f })
    } else {
      const r = await db.recipes.get(e.refId)
      if (r) setPicked({ kind: 'recipe', item: r })
    }
  }

  if (picked) {
    return (
      <AmountForm
        picked={picked}
        onCancel={() => setPicked(null)}
        onSave={async (amount) => {
          await db.diary.add({
            id: newId(), updatedAt: Date.now(), date, meal, kind: picked.kind,
            refId: picked.item.id, amount, name: picked.item.name,
          })
          navigate(`/?date=${date}`)
        }}
        meal={meal}
        setMeal={setMeal}
      />
    )
  }

  return (
    <section>
      <h1>Hinzufügen</h1>
      <div className="segmented">
        <button className={tab === 'foods' ? 'active' : ''} onClick={() => setTab('foods')}>Lebensmittel</button>
        <button className={tab === 'recipes' ? 'active' : ''} onClick={() => setTab('recipes')}>Rezepte</button>
      </div>
      <div className="search-row">
        <input className="search" type="search" placeholder="Suchen …" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
        {tab === 'foods' && <button className="ghost" onClick={() => setScanning(true)} aria-label="Barcode scannen">▥ Scan</button>}
      </div>
      {scanning && <BarcodeScanner onCode={onCode} onClose={() => setScanning(false)} />}
      {scanMsg && <p className="banner">{scanMsg}</p>}
      <ul className="list">
        {tab === 'foods' && query.trim().length < 2 && recent?.map((e) => (
          <li key={e.id}><button className="list-btn" onClick={() => pickRecent(e)}><span>{e.name}</span><span className="muted small">zuletzt</span></button></li>
        ))}
        {tab === 'foods' && foods?.map((f) => (
          <li key={f.id}><button className="list-btn" onClick={() => setPicked({ kind: 'food', item: f })}><span>{f.name}</span><span className="muted">{Math.round(f.per100.kcal ?? 0)} kcal</span></button></li>
        ))}
        {tab === 'recipes' && recipes?.map((r) => (
          <li key={r.id}><button className="list-btn" onClick={() => setPicked({ kind: 'recipe', item: r })}><span>{r.name}</span><span className="muted small">{r.source === 'custom' ? 'eigenes' : ''}</span></button></li>
        ))}
      </ul>
    </section>
  )
}

function AmountForm({ picked, onCancel, onSave, meal, setMeal }: {
  picked: Picked; onCancel: () => void; onSave: (amount: number) => void
  meal: DiaryEntry['meal']; setMeal: (m: DiaryEntry['meal']) => void
}) {
  const isFood = picked.kind === 'food'
  const [amount, setAmount] = useState(isFood ? 100 : 1)
  const [base, setBase] = useState<Nutrients>({})
  useEffect(() => {
    if (picked.kind === 'food') setBase(scale(picked.item.per100, 1 / 100))
    else recipeNutrientsPerServing(picked.item).then(setBase)
  }, [picked])
  const n = scale(base, amount)
  const portions = picked.kind === 'food' ? picked.item.portions ?? [] : []

  return (
    <section>
      <h1>{picked.item.name}</h1>
      {picked.kind === 'recipe' && <p className="muted small">1 Portion ≈ {Math.round(recipeGramsPerServing(picked.item))} g</p>}
      <div className="card form">
        <label>{isFood ? 'Menge (g)' : 'Portionen'}
          <input type="number" inputMode="decimal" step={isFood ? 1 : 0.25} value={amount} onFocus={(e) => e.target.select()} onChange={(e) => setAmount(Number(e.target.value))} />
        </label>
        {portions.length > 0 && (
          <div className="chips">
            {portions.map((p) => <button key={p.label} className="chip" onClick={() => setAmount(p.grams)}>{p.label}</button>)}
          </div>
        )}
        <label>Mahlzeit
          <select value={meal} onChange={(e) => setMeal(e.target.value as DiaryEntry['meal'])}>
            {MEALS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
          </select>
        </label>
        <div className="stat-row">
          <div className="stat"><span className="stat-value">{fmt(n.kcal)}</span><span className="stat-label">kcal</span></div>
          <div className="stat"><span className="stat-value">{fmt(n.protein)}</span><span className="stat-label">Eiweiß g</span></div>
          <div className="stat"><span className="stat-value">{fmt(n.carbs)}</span><span className="stat-label">KH g</span></div>
          <div className="stat"><span className="stat-value">{fmt(n.fat)}</span><span className="stat-label">Fett g</span></div>
        </div>
        <button onClick={() => amount > 0 && onSave(amount)}>Eintragen</button>
        <button className="ghost" onClick={onCancel}>Zurück</button>
      </div>
    </section>
  )
}

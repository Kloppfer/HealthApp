import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db, newId, type Food, type Recipe, type RecipeIngredient } from '../lib/db'
import { fmt } from '../lib/diary'
import { addNutrients, type Nutrients } from '../lib/nutrients'
import { useFoodSearch } from './FoodsPage'

export default function RecipeEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const existing = useLiveQuery(async () => (id ? (await db.recipes.get(decodeURIComponent(id))) ?? null : null), [id])
  const [draft, setDraft] = useState<Recipe | null>(null)
  const [foods, setFoods] = useState<Record<string, Food>>({})
  const [query, setQuery] = useState('')
  const results = useFoodSearch(query, 15)

  useEffect(() => {
    if (draft || existing === undefined) return
    const r: Recipe = existing ?? { id: newId(), updatedAt: 0, name: '', source: 'custom', servings: 1, ingredients: [] }
    setDraft(r)
    db.foods.bulkGet(r.ingredients.map((i) => i.foodId)).then((fs) =>
      setFoods(Object.fromEntries(fs.filter(Boolean).map((f) => [f!.id, f!]))),
    )
  }, [existing, draft])
  if (!draft) return null

  const total = draft.ingredients.reduce<Nutrients>((t, i) => (foods[i.foodId] ? addNutrients(t, foods[i.foodId].per100, i.grams / 100) : t), {})
  const setIng = (idx: number, ing: RecipeIngredient | null) => {
    const list = [...draft.ingredients]
    if (ing) list[idx] = ing
    else list.splice(idx, 1)
    setDraft({ ...draft, ingredients: list })
  }

  return (
    <section>
      <h1>{existing ? 'Rezept bearbeiten' : 'Neues Rezept'}</h1>
      <div className="card form">
        <label>Name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="z. B. Mein Porridge" /></label>
        <label>Portionen<input type="number" min={1} value={draft.servings} onChange={(e) => setDraft({ ...draft, servings: Math.max(1, Number(e.target.value)) })} /></label>
      </div>
      <div className="card">
        <h2>Zutaten</h2>
        <ul className="entries">
          {draft.ingredients.map((ing, i) => (
            <li key={i}>
              <span>{foods[ing.foodId]?.name ?? '…'}{ing.note && <span className="muted small block">{ing.note}</span>}</span>
              <span className="ing-amount">
                <input type="number" inputMode="decimal" value={ing.grams} onChange={(e) => setIng(i, { ...ing, grams: Number(e.target.value) })} /> g
                <button className="ghost small" onClick={() => setIng(i, null)} aria-label="Entfernen">✕</button>
              </span>
            </li>
          ))}
        </ul>
        <input className="search" type="search" placeholder="Zutat hinzufügen …" value={query} onChange={(e) => setQuery(e.target.value)} />
        <ul className="list">
          {results?.map((f) => (
            <li key={f.id}>
              <button className="list-btn" onClick={() => {
                setFoods({ ...foods, [f.id]: f })
                setDraft({ ...draft, ingredients: [...draft.ingredients, { foodId: f.id, grams: 100 }] })
                setQuery('')
              }}>
                <span>{f.name}</span><span className="muted">{Math.round(f.per100.kcal ?? 0)} kcal</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="muted small">Gesamt: {fmt(total.kcal)} kcal · pro Portion {fmt((total.kcal ?? 0) / draft.servings)} kcal</p>
      </div>
      <div className="card form">
        <label>Zubereitung (optional)<textarea rows={5} value={draft.instructions ?? ''} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} /></label>
      </div>
      <button
        disabled={!draft.name.trim() || draft.ingredients.length === 0}
        onClick={async () => {
          await db.recipes.put({ ...draft, name: draft.name.trim(), updatedAt: Date.now() })
          navigate(`/recipes/${encodeURIComponent(draft.id)}`, { replace: true })
        }}
      >Speichern</button>
    </section>
  )
}

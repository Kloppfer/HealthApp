import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import NutrientBars from '../components/NutrientBars'
import { db, newId, today } from '../lib/db'
import { fmt, recipeGramsPerServing, recipeNutrientsPerServing } from '../lib/diary'
import { dailyTargetKcal } from '../lib/energy'
import { referenceValues, type Nutrients } from '../lib/nutrients'
import { useProfile } from '../lib/profile'

export default function RecipeDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const recipe = useLiveQuery(() => db.recipes.get(decodeURIComponent(id ?? '')), [id])
  const foods = useLiveQuery(async () => (recipe ? db.foods.bulkGet(recipe.ingredients.map((i) => i.foodId)) : []), [recipe])
  const profile = useProfile()
  const [perServing, setPerServing] = useState<Nutrients>({})
  useEffect(() => { if (recipe) recipeNutrientsPerServing(recipe).then(setPerServing) }, [recipe])
  if (!recipe || !profile) return null
  const targets = referenceValues(profile.sex, profile.weightKg, dailyTargetKcal(profile))

  const copy = async () => {
    const id = newId()
    await db.recipes.add({ ...recipe, id, source: 'custom', name: recipe.name + ' (angepasst)', updatedAt: Date.now() })
    navigate(`/recipes/${encodeURIComponent(id)}/edit`)
  }
  const remove = async () => {
    await db.recipes.update(recipe.id, { deleted: true, updatedAt: Date.now() })
    navigate('/recipes')
  }

  return (
    <section>
      <h1>{recipe.name}</h1>
      <p className="muted small">
        {recipe.servings} Portion{recipe.servings === 1 ? '' : 'en'} · 1 Portion ≈ {Math.round(recipeGramsPerServing(recipe))} g · {fmt(perServing.kcal)} kcal
        {recipe.sourceUrl && <> · <a href={recipe.sourceUrl} target="_blank" rel="noreferrer">Quelle</a></>}
      </p>
      <div className="actions">
        <Link className="button-link" to={`/add?date=${today()}&recipe=${encodeURIComponent(recipe.id)}`}>Eintragen</Link>
        {recipe.source === 'custom'
          ? <><Link className="button-link ghost" to={`/recipes/${encodeURIComponent(recipe.id)}/edit`}>Bearbeiten</Link><button className="ghost" onClick={remove}>Löschen</button></>
          : <button className="ghost" onClick={copy}>Kopieren und anpassen</button>}
      </div>
      <div className="card">
        <h2>Zutaten</h2>
        <ul className="entries">
          {recipe.ingredients.map((ing, i) => (
            <li key={i}>
              <span>
                {ing.note ?? foods?.[i]?.name ?? 'Unbekannt'}
                {ing.note && foods?.[i] && <span className="muted small block">≈ {foods[i]!.name}</span>}
              </span>
              <span className="muted">{Math.round(ing.grams)} g</span>
            </li>
          ))}
        </ul>
      </div>
      {recipe.instructions && (
        <div className="card"><h2>Zubereitung</h2><p className="pre">{recipe.instructions}</p></div>
      )}
      <div className="card">
        <h2>Pro Portion im Vergleich zum Tagesbedarf</h2>
        <NutrientBars total={perServing} targets={targets} groups={['macro', 'vitamin', 'mineral']} />
      </div>
      {recipe.source === 'builtin' && (
        <p className="muted small">
          Mengen und Nährwerte sind automatisch aus dem Rezepttext geschätzt und können abweichen. Mit „Kopieren und anpassen“ kannst du sie korrigieren.
        </p>
      )}
      {recipe.attribution && <p className="muted small">{recipe.attribution}</p>}
    </section>
  )
}

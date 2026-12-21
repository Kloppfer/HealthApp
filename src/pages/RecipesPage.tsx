import { useLiveQuery } from 'dexie-react-hooks'
import { useDeferredValue, useState } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../lib/db'

export default function RecipesPage() {
  const [query, setQuery] = useState('')
  const q = useDeferredValue(query.trim().toLowerCase())
  const recipes = useLiveQuery(async () => {
    const words = q.split(/\s+/).filter(Boolean)
    const list = await db.recipes.filter((r) => !r.deleted && words.every((w) => r.name.toLowerCase().includes(w) || (r.tags ?? []).some((t) => t.toLowerCase().includes(w)))).toArray()
    return list.sort((a, b) => (a.source === b.source ? a.name.localeCompare(b.name, 'de') : a.source === 'custom' ? -1 : 1))
  }, [q])

  return (
    <section>
      <div className="row-between">
        <h1>Rezepte</h1>
        <Link className="button-link" to="/recipes/new">+ Neu</Link>
      </div>
      <input className="search" type="search" placeholder="Rezept suchen …" value={query} onChange={(e) => setQuery(e.target.value)} />
      <p className="muted small">{recipes?.length ?? 0} Rezepte</p>
      <ul className="list">
        {recipes?.slice(0, 200).map((r) => (
          <li key={r.id}>
            <Link to={`/recipes/${encodeURIComponent(r.id)}`}>
              <span>{r.name}</span>
              <span className="muted small">{r.source === 'custom' ? 'eigenes' : r.id.startsWith('rx:mdb') ? 'international' : (r.tags ?? [])[0] ?? ''}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

import { useDeferredValue, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../lib/db'

/** Simple word-based search: every word must occur in the name. */
export function useFoodSearch(query: string, limit = 50) {
  const q = useDeferredValue(query.trim().toLowerCase())
  return useLiveQuery(async () => {
    if (q.length < 2) return []
    const words = q.split(/\s+/)
    const hits = await db.foods
      .filter((f) => !f.deleted && words.every((w) => f.name.toLowerCase().includes(w)))
      .limit(400)
      .toArray()
    // Prefer names that start with the query and shorter, more generic names.
    hits.sort((a, b) => {
      const as = a.name.toLowerCase().startsWith(words[0]) ? 0 : 1
      const bs = b.name.toLowerCase().startsWith(words[0]) ? 0 : 1
      return as - bs || a.name.length - b.name.length
    })
    return hits.slice(0, limit)
  }, [q, limit])
}

export default function FoodsPage() {
  const [query, setQuery] = useState('')
  const results = useFoodSearch(query)
  const count = useLiveQuery(() => db.foods.count())

  return (
    <section>
      <h1>Lebensmittel</h1>
      <input
        className="search"
        type="search"
        placeholder="Suchen, z. B. Haferflocken"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoFocus
      />
      <p className="muted small">{count ?? 0} Lebensmittel in der Datenbank</p>
      <ul className="list">
        {results?.map((f) => (
          <li key={f.id}>
            <Link to={`/foods/${encodeURIComponent(f.id)}`}>
              <span>{f.name}</span>
              <span className="muted">{Math.round(f.per100.kcal ?? 0)} kcal</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="muted small">
        Nährwerte: Max Rubner-Institut (2025), Bundeslebensmittelschlüssel (BLS) 4.0,{' '}
        <a href="https://www.blsdb.de" target="_blank" rel="noreferrer">blsdb.de</a>, Lizenz{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noreferrer">CC BY 4.0</a>.
      </p>
    </section>
  )
}

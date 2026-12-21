import { useLiveQuery } from 'dexie-react-hooks'
import { useParams } from 'react-router-dom'
import { db } from '../lib/db'
import { NUTRIENTS } from '../lib/nutrients'

function fmt(v: number | undefined): string {
  if (v === undefined) return '–'
  return v >= 10 ? Math.round(v).toLocaleString('de-DE') : v.toLocaleString('de-DE', { maximumFractionDigits: 2 })
}

export default function FoodDetailPage() {
  const { id } = useParams()
  const food = useLiveQuery(() => db.foods.get(decodeURIComponent(id ?? '')), [id])
  if (!food) return null
  const groups = [
    ['Energie und Makronährstoffe', ['energy', 'macro']],
    ['Vitamine', ['vitamin']],
    ['Mineralstoffe', ['mineral']],
  ] as const

  return (
    <section>
      <h1>{food.name}</h1>
      {food.category && <p className="muted">{food.category}</p>}
      <p className="muted small">Nährwerte pro 100 g</p>
      {groups.map(([title, gs]) => (
        <div className="card" key={title}>
          <h2>{title}</h2>
          <table className="nutrients">
            <tbody>
              {NUTRIENTS.filter((n) => (gs as readonly string[]).includes(n.group)).map((n) => (
                <tr key={n.key}>
                  <td>{n.label}</td>
                  <td className="num">{fmt(food.per100[n.key])} {n.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  )
}

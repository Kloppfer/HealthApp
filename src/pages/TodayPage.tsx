import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import NutrientBars from '../components/NutrientBars'
import { db, today } from '../lib/db'
import { deleteEntry, fmt, formatAmount, loadDay, MEALS, shiftDate } from '../lib/diary'
import { dailyTargetKcal } from '../lib/energy'
import { referenceValues } from '../lib/nutrients'
import { useProfile } from '../lib/profile'

export default function TodayPage() {
  const [params, setParams] = useSearchParams()
  const date = params.get('date') ?? today()
  const profile = useProfile()
  const day = useLiveQuery(() => loadDay(date), [date])
  // Re-run when any diary row changes (loadDay reads several tables).
  useLiveQuery(() => db.diary.count())
  const [showDetails, setShowDetails] = useState(false)
  if (!profile || !day) return null

  const target = dailyTargetKcal(profile)
  const targets = referenceValues(profile.sex, profile.weightKg, target)
  const eaten = Math.round(day.total.kcal ?? 0)
  const label = new Date(date + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <section>
      <div className="date-nav">
        <button className="ghost" onClick={() => setParams({ date: shiftDate(date, -1) })}>‹</button>
        <div>
          <h1>{date === today() ? 'Heute' : label}</h1>
          {date === today() && <p className="muted">{label}</p>}
        </div>
        <button className="ghost" onClick={() => setParams({ date: shiftDate(date, 1) })}>›</button>
      </div>

      <div className="card stat-row">
        <div className="stat"><span className="stat-value">{eaten}</span><span className="stat-label">gegessen</span></div>
        <div className="stat"><span className="stat-value">{target}</span><span className="stat-label">Ziel</span></div>
        <div className="stat">
          <span className={`stat-value ${target - eaten < 0 ? 'neg' : ''}`}>{target - eaten}</span>
          <span className="stat-label">übrig (kcal)</span>
        </div>
      </div>

      {MEALS.map((m) => {
        const items = day.entries.filter((e) => e.entry.meal === m.key)
        const kcal = items.reduce((s, e) => s + (e.nutrients.kcal ?? 0), 0)
        return (
          <div className="card" key={m.key}>
            <div className="row-between">
              <h2>{m.label}</h2>
              <span className="muted small">{Math.round(kcal)} kcal</span>
            </div>
            <ul className="entries">
              {items.map(({ entry, nutrients }) => (
                <li key={entry.id}>
                  <div>
                    <div>{entry.name}</div>
                    <div className="muted small">{formatAmount(entry)} · {fmt(nutrients.kcal)} kcal</div>
                  </div>
                  <button className="ghost small" aria-label="Löschen" onClick={() => deleteEntry(entry.id)}>✕</button>
                </li>
              ))}
            </ul>
            <Link className="add-link" to={`/add?date=${date}&meal=${m.key}`}>+ Hinzufügen</Link>
          </div>
        )
      })}

      <div className="card">
        <h2>Makronährstoffe</h2>
        <NutrientBars total={day.total} targets={targets} groups={['macro']} />
      </div>
      <div className="card">
        <div className="row-between">
          <h2>Vitamine und Mineralstoffe</h2>
          <button className="ghost small" onClick={() => setShowDetails(!showDetails)}>{showDetails ? 'Weniger' : 'Anzeigen'}</button>
        </div>
        {showDetails && <NutrientBars total={day.total} targets={targets} groups={['vitamin', 'mineral']} />}
      </div>
    </section>
  )
}

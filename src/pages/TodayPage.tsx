import { bmr, dailyTargetKcal } from '../lib/energy'
import { useProfile } from '../lib/profile'

export default function TodayPage() {
  const profile = useProfile()
  if (!profile) return null
  const target = dailyTargetKcal(profile)
  const date = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <section>
      <h1>Heute</h1>
      <p className="muted">{date}</p>
      <div className="card stat-row">
        <div className="stat"><span className="stat-value">0</span><span className="stat-label">gegessen (kcal)</span></div>
        <div className="stat"><span className="stat-value">{target}</span><span className="stat-label">Tagesziel (kcal)</span></div>
        <div className="stat"><span className="stat-value">{bmr(profile)}</span><span className="stat-label">Grundumsatz</span></div>
      </div>
      <div className="card">
        <h2>Bald hier</h2>
        <p className="muted">Mahlzeiten erfassen, Sport, Gewicht und die Nährstoffauswertung kommen in den nächsten Schritten.</p>
      </div>
    </section>
  )
}

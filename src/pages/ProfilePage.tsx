import { useEffect, useState } from 'react'
import { bmr, dailyTargetKcal, type ProfileData } from '../lib/energy'
import { NUTRIENTS, referenceValues } from '../lib/nutrients'
import { saveProfile, useProfile } from '../lib/profile'

const PAL_OPTIONS = [
  { value: 1.2, label: 'Überwiegend sitzend, wenig Bewegung' },
  { value: 1.4, label: 'Bürojob, etwas Bewegung im Alltag' },
  { value: 1.6, label: 'Viel Stehen oder Gehen' },
  { value: 1.8, label: 'Körperlich anstrengende Arbeit' },
]

export default function ProfilePage() {
  const stored = useProfile()
  const [form, setForm] = useState<ProfileData | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (stored && !form) setForm(stored)
  }, [stored, form])

  if (!form) return null
  const set = <K extends keyof ProfileData>(k: K, v: ProfileData[K]) => {
    setForm({ ...form, [k]: v })
    setSaved(false)
  }
  const kcal = dailyTargetKcal(form)
  const refs = referenceValues(form.sex, form.weightKg, kcal)

  return (
    <section>
      <h1>Profil</h1>
      <form
        className="card form"
        onSubmit={async (e) => {
          e.preventDefault()
          await saveProfile(form)
          setSaved(true)
        }}
      >
        <label>Geschlecht
          <select value={form.sex} onChange={(e) => set('sex', e.target.value as ProfileData['sex'])}>
            <option value="female">weiblich</option>
            <option value="male">männlich</option>
          </select>
        </label>
        <label>Geburtsjahr
          <input type="number" value={form.birthYear} onChange={(e) => set('birthYear', Number(e.target.value))} />
        </label>
        <label>Größe (cm)
          <input type="number" value={form.heightCm} onChange={(e) => set('heightCm', Number(e.target.value))} />
        </label>
        <label>Gewicht (kg)
          <input type="number" step="0.1" value={form.weightKg} onChange={(e) => set('weightKg', Number(e.target.value))} />
        </label>
        <label>Alltagsaktivität
          <select value={form.pal} onChange={(e) => set('pal', Number(e.target.value))}>
            {PAL_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        <label>Ziel (kcal pro Tag)
          <select value={form.goalOffsetKcal} onChange={(e) => set('goalOffsetKcal', Number(e.target.value))}>
            <option value={-500}>Abnehmen (−500 kcal)</option>
            <option value={-250}>Langsam abnehmen (−250 kcal)</option>
            <option value={0}>Gewicht halten</option>
            <option value={250}>Zunehmen (+250 kcal)</option>
          </select>
        </label>
        <button type="submit">{saved ? 'Gespeichert ✓' : 'Speichern'}</button>
      </form>

      <div className="card">
        <h2>Dein Bedarf (Schätzung)</h2>
        <p>Grundumsatz: <strong>{bmr(form)} kcal</strong>, Tagesziel ohne Sport: <strong>{kcal} kcal</strong></p>
        <table className="nutrients">
          <tbody>
            {NUTRIENTS.filter((n) => refs[n.key]).map((n) => (
              <tr key={n.key}>
                <td>{n.label}</td>
                <td className="num">{refs[n.key]!.kind === 'max' ? 'max. ' : ''}{refs[n.key]!.value.toLocaleString('de-DE')} {n.unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted small">Richtwerte nach den D-A-CH-Referenzwerten der DGE für Erwachsene, gerundet.</p>
      </div>
    </section>
  )
}

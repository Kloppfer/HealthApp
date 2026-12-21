import { NUTRIENTS, type Nutrients, type NutrientKey, type Target } from '../lib/nutrients'
import { fmt } from '../lib/diary'

interface Props {
  total: Nutrients
  targets: Partial<Record<NutrientKey, Target>>
  groups: ('macro' | 'vitamin' | 'mineral')[]
}

/** Horizontal bars comparing intake with the daily reference value. */
export default function NutrientBars({ total, targets, groups }: Props) {
  return (
    <div className="bars">
      {NUTRIENTS.filter((n) => groups.includes(n.group as Props['groups'][number]) && targets[n.key]).map((n) => {
        const t = targets[n.key]!
        const v = total[n.key] ?? 0
        const pct = t.value > 0 ? (v / t.value) * 100 : 0
        const state = t.kind === 'max' ? (pct > 100 ? 'bad' : 'ok') : pct >= 100 ? 'good' : pct >= 60 ? 'ok' : 'low'
        return (
          <div className="bar" key={n.key}>
            <div className="bar-label">
              <span>{n.label}</span>
              <span className="muted">
                {fmt(v)} / {t.kind === 'max' ? 'max. ' : ''}{fmt(t.value)} {n.unit}
              </span>
            </div>
            <div className="bar-track">
              <div className={`bar-fill ${state}`} style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

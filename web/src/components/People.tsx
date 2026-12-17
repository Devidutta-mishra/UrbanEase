import type { Unlock } from '../lib/types'

/** Everyone who will stay, as declared by the tenant. */
export default function People({ t }: { t: Unlock['tenant'] }) {
  const all = [{ name: t.name, type: t.type, age: t.age, aadhaarLast4: t.aadhaarLast4 }, ...t.companions]
  const extras = ([['College', t.college], ['Company', t.company], ['Home town', t.hometown], ['Emergency contact', t.emergencyPhone], ['About', t.about]] as const).filter(([, v]) => v)
  return (
    <>
      <ul className="mini-list">
        {all.map((p, i) => (
          <li key={i}><strong>{p.name}</strong><small>{p.type}, {p.age} years</small><small>Aadhaar XXXX XXXX {p.aadhaarLast4}</small></li>
        ))}
      </ul>
      {extras.length > 0 && <dl className="facts">{extras.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
    </>
  )
}

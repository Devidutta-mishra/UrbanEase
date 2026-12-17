import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../lib/auth'
import { saveTenantDetails, useLive, watchTenantDetails } from '../lib/data'
import type { Person, TenantDetails } from '../lib/types'
import { PageHead, Spinner, useAction } from '../components/ui'
import Icon from '../components/Icon'

type Draft = { name: string; type: string; age: string; aadhaar: string; photo: boolean; preview?: string }
const blank = (): Draft => ({ name: '', type: '', age: '', aadhaar: '', photo: false })
/** Stored numbers show as masked; only the last four digits are ever saved. */
const fromSaved = (p: Partial<Person>): Draft => ({ name: p.name ?? '', type: p.type ?? '', age: p.age ? String(p.age) : '', aadhaar: p.aadhaarLast4 ? `XXXX XXXX ${p.aadhaarLast4}` : '', photo: !!p.aadhaarPhoto })
const digits = (s: string) => s.replace(/\s/g, '')
const validAadhaar = (s: string) => /^\d{12}$/.test(digits(s)) || /^X{8}\d{4}$/.test(digits(s))
const toPerson = (d: Draft): Person => ({ name: d.name.trim(), type: d.type as Person['type'], age: Number(d.age), aadhaarLast4: digits(d.aadhaar).slice(-4), aadhaarPhoto: d.photo })

function PersonFields({ d, set, withName }: { d: Draft; set: (d: Draft) => void; withName: boolean }) {
  return (
    <>
      {withName && <label className="input span2"><span>Full name *</span><input value={d.name} onChange={(e) => set({ ...d, name: e.target.value })} maxLength={80} /></label>}
      <label className="input"><span>I am a / They are a *</span>
        <select value={d.type} onChange={(e) => set({ ...d, type: e.target.value })}><option value="">Select</option><option>Student</option><option>Bachelor</option></select></label>
      <label className="input"><span>Age *</span><input type="number" inputMode="numeric" min={16} max={99} value={d.age} onChange={(e) => set({ ...d, age: e.target.value })} /></label>
      <label className="input"><span>Aadhaar card number *</span>
        <input inputMode="numeric" value={d.aadhaar} maxLength={14} placeholder="12 digits" autoComplete="off"
          onFocus={() => d.aadhaar.startsWith('XXXX') && set({ ...d, aadhaar: '' })} onChange={(e) => set({ ...d, aadhaar: e.target.value })} />
        <small className="muted">Only the last 4 digits are saved.</small></label>
      <label className="input"><span>Aadhaar card photo *</span>
        <span className={d.photo ? 'file-box done' : 'file-box'}>
          {d.preview ? <img src={d.preview} alt="Selected Aadhaar card" /> : <Icon name={d.photo ? 'check' : 'upload'} />}
          {d.photo ? 'Photo selected' : 'Choose a clear photo'}
          <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) set({ ...d, photo: true, preview: URL.createObjectURL(f) }) }} />
        </span>
        <small className="muted">Prototype: the photo stays on your device and is not uploaded.</small></label>
    </>
  )
}

export default function TenantDetailsPage() {
  const { user, profile } = useAuth()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')
  const saved = useLive(watchTenantDetails(user!.uid), [user!.uid], null)
  const { busy, run } = useAction()
  const [me, setMe] = useState<Draft>(blank())
  const [others, setOthers] = useState<Draft[]>([])
  const [extra, setExtra] = useState({ college: '', company: '', hometown: '', emergencyPhone: '', about: '' })
  const [error, setError] = useState('')

  useEffect(() => {
    const d = saved.data
    if (!d) return
    setMe(fromSaved(d)); setOthers(d.companions.map(fromSaved))
    setExtra({ college: d.college, company: d.company, hometown: d.hometown, emergencyPhone: d.emergencyPhone, about: d.about })
  }, [saved.data])

  if (saved.loading) return <div className="page"><Spinner /></div>

  const count = others.length + 1
  const setCount = (n: number) => setOthers((o) => Array.from({ length: n - 1 }, (_, i) => o[i] ?? blank()))

  const submit = (e: FormEvent) => {
    e.preventDefault(); setError('')
    const check = (d: Draft, who: string, named: boolean) => {
      if (named && d.name.trim().length < 2) return `${who}: please enter the full name.`
      if (!d.type) return `${who}: please choose Student or Bachelor.`
      if (!(Number(d.age) >= 16 && Number(d.age) <= 99)) return `${who}: please enter an age between 16 and 99.`
      if (!validAadhaar(d.aadhaar)) return `${who}: the Aadhaar number must have 12 digits.`
      if (!d.photo) return `${who}: please choose an Aadhaar card photo.`
      return ''
    }
    const problem = check(me, 'Your details', false) || others.map((o, i) => check(o, `Person ${i + 2}`, true)).find(Boolean)
    if (problem) return setError(problem)
    if (!profile?.phoneNumber) return setError('Please add your phone number in your profile first.')
    const { name: _n, ...mine } = toPerson(me)
    const details: TenantDetails = { uid: user!.uid, ...mine, ...extra, companions: others.map(toPerson) }
    run('save', async () => { await saveTenantDetails(details); if (next) nav(next, { replace: true }) }, 'Your details have been saved.')
  }

  const text = (k: keyof typeof extra, label: string, type = 'text') =>
    <label className="input"><span>{label}</span><input type={type} value={extra[k]} maxLength={120} onChange={(e) => setExtra({ ...extra, [k]: e.target.value })} /></label>

  return (
    <div className="page narrow-wide">
      <PageHead title="Tenant details" text={next ? 'Please complete these details before viewing owner information.' : 'Owners see these details when you view their property.'} />
      <form className="listing-form" onSubmit={submit} noValidate>
        <section className="panel form-section">
          <div><h2>Your details</h2><p className="muted">{profile?.displayName} · {profile?.phoneNumber}</p></div>
          <div className="form-grid"><PersonFields d={me} set={setMe} withName={false} /></div>
        </section>
        <section className="panel form-section">
          <div><h2>Who will stay</h2><p className="muted">Include yourself. Details are required for every person.</p></div>
          <div className="form-grid">
            <label className="input span2"><span>Number of people staying *</span>
              <select value={count} onChange={(e) => setCount(Number(e.target.value))}>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}{n === 1 ? ' (only me)' : ''}</option>)}</select></label>
            {others.map((o, i) => (
              <fieldset className="person span2" key={i}>
                <legend>Person {i + 2}</legend>
                <div className="form-grid"><PersonFields d={o} set={(d) => setOthers(others.map((x, n) => (n === i ? d : x)))} withName /></div>
              </fieldset>
            ))}
          </div>
        </section>
        <section className="panel form-section">
          <div><h2>More about you</h2><p className="muted">Optional, but it helps owners trust you.</p></div>
          <div className="form-grid">
            {text('college', 'College or university')}{text('company', 'Company or employer')}
            {text('hometown', 'Home town')}{text('emergencyPhone', 'Emergency contact number', 'tel')}
            <label className="input span2"><span>About you</span><textarea rows={3} maxLength={500} value={extra.about} onChange={(e) => setExtra({ ...extra, about: e.target.value })} /></label>
          </div>
        </section>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions"><button className="btn" disabled={busy === 'save'}>{busy === 'save' ? 'Saving…' : next ? 'Save and continue' : 'Save details'}</button></div>
      </form>
    </div>
  )
}

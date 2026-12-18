import { useState } from 'react'
import { Link } from 'react-router'
import { allowed, deleteListing, moderate, type Action } from '../lib/data'
import { date } from '../lib/format'
import { APPROVAL_LABEL, type Property } from '../lib/types'
import { useAction } from './ui'

const FIELDS = ['Title', 'Rent', 'Bedrooms', 'Bathrooms', 'Furnishing', 'Floor', 'Description', 'Photos', 'Location']

/** Admin actions for one listing, shared by the approvals list and the property page. */
export default function Moderation({ p, onDeleted }: { p: Property; onDeleted?: () => void }) {
  const { busy, run } = useAction()
  const [form, setForm] = useState<'reject' | 'changes' | ''>('')
  const [comment, setComment] = useState('')
  const [fields, setFields] = useState<string[]>([])
  const can = (a: Action) => allowed[a](p.approvalStatus)
  const act = (a: Action, done: string, ask?: string) => (!ask || confirm(ask)) && run(a, () => moderate(p, a), done)

  return (
    <>
      <div className="row-actions">
        {can('approve') && <button className="btn small" disabled={!!busy} onClick={() => act('approve', 'Listing approved and published.')}>Approve</button>}
        {can('changes') && <button className="btn secondary small" onClick={() => setForm('changes')}>Request changes</button>}
        {can('reject') && <button className="btn danger small" onClick={() => setForm('reject')}>Reject</button>}
        {can('hide') && <button className="btn secondary small" disabled={!!busy} onClick={() => act('hide', 'Listing hidden.', 'Hide this listing from tenants?')}>Hide</button>}
        {can('unhide') && <button className="btn small" disabled={!!busy} onClick={() => act('unhide', 'Listing restored.')}>Unhide</button>}
        {can('archive') && <button className="btn secondary small" disabled={!!busy} onClick={() => act('archive', 'Listing archived.', 'Archive this listing?')}>Archive</button>}
        <Link className="btn secondary small" to={`/admin/edit/${p.propertyId}`}>Edit</Link>
        <button className="btn danger small" disabled={!!busy} onClick={() => confirm(`Delete “${p.title}” permanently? Tenants who already paid keep their record.`)
          && run('delete', () => deleteListing(p, p.ownerId), 'Listing deleted.').then((ok) => ok && onDeleted?.())}>Delete</button>
      </div>
      {form && (
        <form className="mod" onSubmit={(e) => {
          e.preventDefault()
          run(form, () => moderate(p, form, comment.trim(), fields), form === 'reject' ? 'Listing rejected.' : 'Changes requested.')
            .then((ok) => { if (ok) { setForm(''); setComment(''); setFields([]) } })
        }}>
          <strong>{form === 'reject' ? 'Reason for rejection' : 'What should the owner change?'}</strong>
          {form === 'changes' && (
            <div className="checks">{FIELDS.map((f) => (
              <label key={f} className={fields.includes(f) ? 'check on' : 'check'}>
                <input type="checkbox" checked={fields.includes(f)} onChange={() => setFields(fields.includes(f) ? fields.filter((x) => x !== f) : [...fields, f])} />{f}
              </label>
            ))}</div>
          )}
          <textarea rows={2} required value={comment} onChange={(e) => setComment(e.target.value)} placeholder="The owner will see this message." />
          <div className="row-actions">
            <button className="btn small" disabled={!comment.trim() || !!busy}>Send</button>
            <button type="button" className="btn secondary small" onClick={() => setForm('')}>Cancel</button>
          </div>
        </form>
      )}
    </>
  )
}

export function History({ p }: { p: Property }) {
  if (!p.reviewHistory.length) return <p className="muted small">No history yet.</p>
  return (
    <ol className="history">
      {[...p.reviewHistory].reverse().map((h, i) => (
        <li key={i}>
          <strong>{APPROVAL_LABEL[h.status] ?? h.status}</strong>
          <small>{date(h.createdAt)} · {h.actorRole === 'admin' ? 'Review team' : 'Owner'}</small>
          {h.comment && <p>{h.comment}</p>}
        </li>
      ))}
    </ol>
  )
}

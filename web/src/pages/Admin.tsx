import { useState } from 'react'
import { Link } from 'react-router'
import { allowed, moderate, setSuspended, useLive, useProfiles, watchAllProperties, watchUsers, type Action } from '../lib/data'
import { date, rupees } from '../lib/format'
import { ROLE_LABEL, type Profile, type Property } from '../lib/types'
import { Badge, Contact, Empty, PageHead, Spinner, useAction } from '../components/ui'

const TABS = [
  ['waiting', 'Waiting', ['pending', 'under_review']], ['approved', 'Live', ['approved']],
  ['returned', 'Returned', ['changes_requested', 'rejected']], ['all', 'All', null],
] as const
const FIELDS = ['Title', 'Rent', 'Bedrooms', 'Bathrooms', 'Furnishing', 'Floor', 'Description', 'Photos', 'Location']

function ListingRow({ p, owner }: { p: Property; owner: Profile | null | undefined }) {
  const { busy, run } = useAction()
  const [form, setForm] = useState<'reject' | 'changes' | ''>('')
  const [comment, setComment] = useState('')
  const [fields, setFields] = useState<string[]>([])
  const can = (a: Action) => allowed[a](p.approvalStatus)
  const act = (a: Action, done: string, ask?: string) => (!ask || confirm(ask)) && run(a, () => moderate(p, a), done)

  return (
    <article className="row">
      <Link to={`/homes/${p.propertyId}`} className="row-thumb">{p.imageUrls[0] ? <img src={p.imageUrls[0]} alt="" /> : null}</Link>
      <div className="row-main">
        <div className="row-title"><Link to={`/homes/${p.propertyId}`}><h3>{p.title || 'Untitled listing'}</h3></Link><Badge status={p.approvalStatus} /></div>
        <p className="muted">{p.location} · {rupees(p.rent)} / month · {date(p.submittedAt || p.createdAt)}</p>
      </div>
      <div className="row-contact"><Contact name={owner?.displayName ?? '…'} phone={owner?.phoneNumber} email={owner?.email} avatar={owner?.avatarUrl} /></div>
      <div className="row-actions">
        {can('approve') && <button className="btn small" disabled={!!busy} onClick={() => act('approve', 'Listing approved and published.')}>Approve</button>}
        {can('changes') && <button className="btn secondary small" onClick={() => setForm('changes')}>Request changes</button>}
        {can('reject') && <button className="btn danger small" onClick={() => setForm('reject')}>Reject</button>}
        {can('hide') && <button className="btn secondary small" disabled={!!busy} onClick={() => act('hide', 'Listing hidden.', 'Hide this listing from tenants?')}>Hide</button>}
        {can('unhide') && <button className="btn small" disabled={!!busy} onClick={() => act('unhide', 'Listing restored.')}>Unhide</button>}
        {can('archive') && <button className="btn secondary small" disabled={!!busy} onClick={() => act('archive', 'Listing archived.', 'Archive this listing?')}>Archive</button>}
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
    </article>
  )
}

export function Approvals() {
  const [tab, setTab] = useState<string>('waiting')
  const props = useLive(watchAllProperties, [], [] as Property[])
  const owners = useProfiles(props.data.map((p) => p.ownerId))
  const inTab = (key: string) => {
    const statuses = TABS.find((t) => t[0] === key)![2] as readonly string[] | null
    return props.data.filter((p) => !statuses || statuses.includes(p.approvalStatus))
  }
  const rows = inTab(tab)

  return (
    <div className="page">
      <PageHead title="Approvals" text="Review listings before tenants can see them." />
      <div className="stats">
        {TABS.map(([k, label]) => <div className="stat" key={k}><span>{label}</span><strong>{inTab(k).length}</strong></div>)}
      </div>
      <div className="tools">
        <div className="seg" role="tablist">{TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>)}</div>
      </div>
      {props.loading ? <Spinner /> : rows.length ? (
        <div className="rows">{rows.map((p) => <ListingRow key={p.propertyId} p={p} owner={owners[p.ownerId]} />)}</div>
      ) : <Empty title="Nothing here" text={tab === 'waiting' ? 'There are no listings waiting for review.' : 'No listings match this filter.'} />}
    </div>
  )
}

export function Users() {
  const users = useLive(watchUsers, [], [] as Profile[])
  const { busy, run } = useAction()
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const rows = users.data.filter((u) => u.role !== 'admin' && (!role || u.role === role)
    && `${u.displayName} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <div className="page">
      <PageHead title="Users" text="Owners and tenants. Suspended users cannot log in or make changes." />
      <div className="tools">
        <input className="search-box" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email" aria-label="Search users" />
        <div className="seg">{[['', 'All'], ['owner', 'Owners'], ['bachelor', 'Tenants']].map(([k, l]) => <button key={l} className={role === k ? 'on' : ''} onClick={() => setRole(k)}>{l}</button>)}</div>
      </div>
      {users.loading ? <Spinner /> : rows.length ? (
        <div className="rows">
          {rows.map((u) => (
            <article className="row plain" key={u.uid}>
              <Contact name={u.displayName} phone={u.phoneNumber} email={u.email} avatar={u.avatarUrl} />
              <div className="row-actions">
                <Badge kind="plain" status={ROLE_LABEL[u.role] ?? 'No role'} />
                {u.suspended && <Badge kind="plain" status="Suspended" />}
                <button className={u.suspended ? 'btn small' : 'btn danger small'} disabled={busy === u.uid}
                  onClick={() => confirm(u.suspended ? `Restore ${u.displayName}?` : `Suspend ${u.displayName}?`) && run(u.uid, () => setSuspended(u.uid, !u.suspended), u.suspended ? 'User restored.' : 'User suspended.')}>
                  {u.suspended ? 'Restore' : 'Suspend'}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : <Empty title="No users found" />}
    </div>
  )
}

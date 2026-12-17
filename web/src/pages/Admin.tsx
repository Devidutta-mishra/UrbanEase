import { useState } from 'react'
import { Link } from 'react-router'
import { setSuspended, useLive, useProfiles, watchAllProperties, watchMyRequests, watchUsers } from '../lib/data'
import Moderation from '../components/Moderation'
import { date, rupees } from '../lib/format'
import { ROLE_LABEL, type Enquiry, type Profile, type Property } from '../lib/types'
import { Badge, Contact, Empty, PageHead, Spinner, useAction } from '../components/ui'

const TABS = [
  ['waiting', 'Waiting', ['pending', 'under_review']], ['approved', 'Live', ['approved']],
  ['returned', 'Returned', ['changes_requested', 'rejected']], ['all', 'All', null],
] as const

function ListingRow({ p, owner }: { p: Property; owner: Profile | null | undefined }) {
  return (
    <article className="row">
      <Link to={`/homes/${p.propertyId}`} className="row-thumb">{p.imageUrls[0] ? <img src={p.imageUrls[0]} alt="" /> : null}</Link>
      <div className="row-main">
        <div className="row-title"><Link to={`/homes/${p.propertyId}`}><h3>{p.title || 'Untitled listing'}</h3></Link><Badge status={p.approvalStatus} /></div>
        <p className="muted">{p.location} · {rupees(p.rent)} / month · {date(p.submittedAt || p.createdAt)}</p>
      </div>
      <div className="row-contact"><Contact name={owner?.displayName ?? '…'} phone={owner?.phoneNumber} email={owner?.email} avatar={owner?.avatarUrl} /></div>
      <Moderation p={p} />
    </article>
  )
}

function UserDetail({ u }: { u: Profile }) {
  const all = useLive(watchAllProperties, [], [] as Property[])
  const reqs = useLive(watchMyRequests(u.uid), [u.uid], [] as Enquiry[])
  const byId = new Map(all.data.map((p) => [p.propertyId, p]))
  const owned = all.data.filter((p) => p.ownerId === u.uid)
  const isOwner = u.role === 'owner'
  const rows = isOwner ? owned.map((p) => ({ id: p.propertyId, title: p.title, note: p.location, status: p.approvalStatus }))
    : reqs.data.map((r) => ({ id: r.propertyId, title: byId.get(r.propertyId)?.title ?? 'Deleted listing', note: date(r.appliedAt), status: r.status }))
  return (
    <div className="mod">
      <strong>{isOwner ? 'Listings' : 'Requests'} ({rows.length})</strong>
      {all.loading || reqs.loading ? <p className="muted small">Loading…</p> : rows.length ? (
        <ul className="mini-list">{rows.map((r, i) => (
          <li key={r.id + i}><Link to={`/homes/${r.id}`}>{r.title || 'Untitled'}</Link><small>{r.note}</small><Badge status={r.status} kind={isOwner ? 'approval' : 'enquiry'} /></li>
        ))}</ul>
      ) : <p className="muted small">Nothing yet.</p>}
    </div>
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
  const [openUid, setOpenUid] = useState('')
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
                <button className="btn secondary small" aria-expanded={openUid === u.uid} onClick={() => setOpenUid(openUid === u.uid ? '' : u.uid)}>{openUid === u.uid ? 'Hide' : 'Details'}</button>
                <button className={u.suspended ? 'btn small' : 'btn danger small'} disabled={busy === u.uid}
                  onClick={() => confirm(u.suspended ? `Restore ${u.displayName}?` : `Suspend ${u.displayName}?`) && run(u.uid, () => setSuspended(u.uid, !u.suspended), u.suspended ? 'User restored.' : 'User suspended.')}>
                  {u.suspended ? 'Restore' : 'Suspend'}
                </button>
              </div>
              {openUid === u.uid && <UserDetail u={u} />}
            </article>
          ))}
        </div>
      ) : <Empty title="No users found" />}
    </div>
  )
}

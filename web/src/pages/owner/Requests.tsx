import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../lib/auth'
import { canMove, moveRequest, useLive, useProfiles, watchOwnerProperties, watchOwnerRequests } from '../../lib/data'
import { date } from '../../lib/format'
import type { Enquiry, Property } from '../../lib/types'
import { Badge, Contact, Empty, PageHead, Spinner, useAction } from '../../components/ui'

const TABS = [['pending', 'Awaiting reply'], ['confirmed', 'Accepted'], ['all', 'All requests']] as const

export default function OwnerRequests() {
  const { user } = useAuth()
  const { busy, run } = useAction()
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('pending')
  const reqs = useLive(watchOwnerRequests(user!.uid), [user!.uid], [] as Enquiry[])
  const props = useLive(watchOwnerProperties(user!.uid), [user!.uid], [] as Property[])
  const byId = new Map(props.data.map((p) => [p.propertyId, p]))
  const people = useProfiles(reqs.data.map((r) => r.bachelorId))
  const rows = reqs.data.filter((r) => tab === 'all' || r.status === tab)
  const count = (t: string) => (t === 'all' ? reqs.data.length : reqs.data.filter((r) => r.status === t).length)

  const act = (r: Enquiry, to: Enquiry['status'], ok: string, ask?: string) =>
    (!ask || confirm(ask)) && run(r.requestId + to, () => moveRequest(r, 'owner', to), ok)

  return (
    <div className="page">
      <PageHead title="Requests" text="Tenants who are interested in your properties. Their contact details are shown below." />
      <div className="seg" role="tablist">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l} <span>{count(k)}</span></button>)}
      </div>
      {reqs.loading ? <Spinner /> : rows.length ? (
        <div className="rows">
          {rows.map((r) => {
            const p = byId.get(r.propertyId)
            const t = people[r.bachelorId]
            return (
              <article className="row" key={r.requestId}>
                <div className="row-contact wide"><Contact name={t?.displayName ?? '…'} phone={t?.phoneNumber} email={t?.email} avatar={t?.avatarUrl} /></div>
                <div className="row-main">
                  <p className="small muted">Requested</p>
                  <Link to={`/homes/${r.propertyId}`}><h3>{p?.title ?? 'Deleted listing'}</h3></Link>
                  <p className="small muted">{date(r.appliedAt)}</p>
                </div>
                <div className="row-actions">
                  <Badge status={r.status} kind="enquiry" />
                  {canMove('owner', r.status, 'confirmed') && <button className="btn small" disabled={!!busy} onClick={() => act(r, 'confirmed', 'Request accepted.')}>Accept</button>}
                  {canMove('owner', r.status, 'rejected') && <button className="btn secondary small" disabled={!!busy} onClick={() => act(r, 'rejected', 'Request declined.', 'Decline this request?')}>Decline</button>}
                  {canMove('owner', r.status, 'completed') && <button className="btn secondary small" disabled={!!busy} onClick={() => act(r, 'completed', 'Marked as completed.', 'Mark this tenancy as completed?')}>Mark completed</button>}
                </div>
              </article>
            )
          })}
        </div>
      ) : <Empty title="No requests here" text={tab === 'pending' ? 'New requests from tenants will appear here.' : 'Nothing to show for this filter.'} />}
    </div>
  )
}

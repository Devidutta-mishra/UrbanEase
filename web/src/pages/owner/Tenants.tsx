import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../lib/auth'
import { useLive, watchOwnerUnlocks } from '../../lib/data'
import { date } from '../../lib/format'
import type { Unlock } from '../../lib/types'
import { Contact, Empty, PageHead, Spinner } from '../../components/ui'
import People from '../../components/People'

export default function Tenants() {
  const { user } = useAuth()
  const list = useLive(watchOwnerUnlocks(user!.uid), [user!.uid], [] as Unlock[])
  const [open, setOpen] = useState('')

  return (
    <div className="page">
      <PageHead title="Interested tenants" text="Students and bachelors who paid to view your properties." />
      {list.loading ? <Spinner /> : list.data.length ? (
        <div className="rows">
          {list.data.map((u) => {
            const people = u.tenant.companions.length + 1
            return (
              <article className="row" key={u.unlockId}>
                <div className="row-contact wide"><Contact name={u.tenant.name} phone={u.tenant.phone} email={u.tenant.email} /></div>
                <div className="row-main">
                  <Link to={`/homes/${u.propertyId}`}><h3>{u.property.title}</h3></Link>
                  <p className="small muted">{u.tenant.type} · {people} {people === 1 ? 'person' : 'people'} · {date(u.paidAt)}</p>
                </div>
                <div className="row-actions">
                  <button className="btn secondary small" aria-expanded={open === u.unlockId} onClick={() => setOpen(open === u.unlockId ? '' : u.unlockId)}>{open === u.unlockId ? 'Hide details' : 'View details'}</button>
                  <a className="btn small" href={`tel:${u.tenant.phone}`}>Call</a>
                </div>
                {open === u.unlockId && <div className="mod"><strong>Who will stay</strong><People t={u.tenant} /></div>}
              </article>
            )
          })}
        </div>
      ) : <Empty title="No tenants yet" text="When a tenant pays to view one of your properties, their details appear here permanently." />}
    </div>
  )
}

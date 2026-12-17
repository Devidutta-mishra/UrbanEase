import { useState } from 'react'
import Icon from './Icon'

const QA = [
  ['How are listings verified?', 'Every new listing, and every change to a published listing, is reviewed by our team. Incomplete or misleading listings are returned to the owner or declined.'],
  ['Are there any charges?', 'Browsing and listing are free. Tenants pay ₹49 once per property to see the owner’s contact details. There is no brokerage.'],
  ['When will I receive the owner’s contact details?', 'Immediately after you pay ₹49 for that property. It stays in My homes permanently.'],
  ['What do owners see about me?', 'Your name, phone number and the details of everyone who will stay, only after you pay for their property.'],
  ['How do I list my property?', 'Create an owner account, add the property details and photographs, and submit the listing. It is published once approved by our team.'],
]

export default function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section className="section faq" id="faq">
      <div>
        <p className="kicker">Support</p>
        <h2>Frequently asked questions</h2>
      </div>
      <div className="qa">
        {QA.map(([q, a], i) => (
          <div key={q} className={open === i ? 'item on' : 'item'}>
            <button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              {q}<span className="plus" aria-hidden><Icon name="arrow" size={16} /></span>
            </button>
            <div className="ans"><p>{a}</p></div>
          </div>
        ))}
      </div>
    </section>
  )
}

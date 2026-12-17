import { useState } from 'react'
import Icon from './Icon'

const QA = [
  ['How are listings verified?', 'Every new listing, and every change to a published listing, is reviewed by our team. Incomplete or misleading listings are returned to the owner or declined.'],
  ['Are there any charges?', 'Browsing, requesting and listing properties are free of charge. As you deal with owners directly, no brokerage applies.'],
  ['When will I receive the owner’s contact details?', 'The owner’s phone number and email are shared with you as soon as you submit a request.'],
  ['Can I cancel a request?', 'Yes. You may cancel a request from your account and submit a new one later if the property is still available.'],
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

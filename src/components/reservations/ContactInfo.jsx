import { Mail, Phone } from 'lucide-react'

export default function ContactInfo({ contact }) {
  if (!contact || (!contact.email && !contact.phone)) {
    return <p className="text-sm text-charcoal/80">No contact details were shared.</p>
  }
  return (
    <ul className="space-y-1 text-sm">
      {contact.phone && (
        <li>
          <a href={`tel:${contact.phone}`} className="inline-flex items-center gap-2 font-medium text-ink hover:underline">
            <Phone className="h-4 w-4 text-gold" aria-hidden="true" />
            {contact.phone}
          </a>
        </li>
      )}
      {contact.email && (
        <li>
          <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-2 font-medium text-ink hover:underline">
            <Mail className="h-4 w-4 text-gold" aria-hidden="true" />
            {contact.email}
          </a>
        </li>
      )}
    </ul>
  )
}
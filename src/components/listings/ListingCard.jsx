import { useState } from 'react'
import { BadgeCheck, BedDouble, Building2, Heart, MapPin } from 'lucide-react'
import Button from '../ui/Button'
import Chip from '../ui/Chip'
import { formatDate, formatLKR } from '../../utils/format'
import {
  availabilityTone,
  facilityLabel,
  getAvailability,
  propertyTypeLabel,
  roomTypeLabel,
} from '../../utils/listingHelpers'

export default function ListingCard({ listing, view = 'grid' }) {
  // For now the heart only changes on screen. Phase 7 saves favourites.
  const [saved, setSaved] = useState(false)
  const availability = getAvailability(listing)
  const isList = view === 'list'
  const unavailable = availability.key === 'reserved' || availability.key === 'rented'
  const roomTypesText = (listing.roomTypes ?? []).map(roomTypeLabel).join(' / ')

  return (
    <article
      className={`lift bg-surface flex overflow-hidden rounded-2xl border border-taupe ${
        isList ? 'flex-col sm:flex-row' : 'flex-col'
      }`}
    >
      <div className={`relative shrink-0 overflow-hidden ${isList ? 'h-48 sm:h-auto sm:w-64' : 'h-44'}`}>
        {listing.coverPhoto ? (
          <img
            src={listing.coverPhoto}
            alt={`Photo of ${listing.title}`}
            loading="lazy"
            className={`h-full w-full object-cover ${unavailable ? 'saturate-50' : ''}`}
          />
        ) : (
          <div className="photo-placeholder flex h-full flex-col items-center justify-center gap-1 text-ink/60">
            <Building2 className="h-10 w-10" aria-hidden="true" />
            <span className="text-xs">No photo yet</span>
          </div>
        )}

        <span className="photo-tag absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold text-white">
          {listing.isDemo ? 'Demo data' : propertyTypeLabel(listing.propertyType)}
        </span>

        <button
          type="button"
          onClick={() => setSaved(!saved)}
          aria-pressed={saved}
          aria-label={saved ? 'Remove from favourites' : 'Save to favourites'}
          className="heart-pop absolute right-3 top-3 rounded-full bg-white/85 p-2 text-navy shadow backdrop-blur hover:bg-white"
        >
          <Heart className={`h-5 w-5 ${saved ? 'fill-rose-500 text-rose-500' : ''}`} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-charcoal/70">
            {propertyTypeLabel(listing.propertyType)}
          </span>
          {listing.verified && (
            <Chip tone="ok">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified
            </Chip>
          )}
        </div>

        <h3 className="mt-2 text-lg leading-snug">{listing.title}</h3>

        <p className="mt-1 flex items-center gap-1 text-sm text-charcoal/80">
          <MapPin className="h-4 w-4 text-gold" aria-hidden="true" />
          {[listing.area, listing.city].filter(Boolean).join(', ')}
        </p>

        <p className="mt-3 text-xl font-bold text-ink">
          {formatLKR(listing.monthlyRent)}
          <span className="text-sm font-medium text-charcoal/70"> / month</span>
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {roomTypesText && (
            <span className="inline-flex items-center gap-1 text-charcoal/80">
              <BedDouble className="h-4 w-4 text-gold" aria-hidden="true" />
              {roomTypesText}
            </span>
          )}
          <Chip tone={availabilityTone[availability.key]} live={availability.key === 'available'}>
            {availability.label}
          </Chip>
          {listing.availableRooms > 0 && !unavailable && (
            <span className="text-xs text-charcoal/70">
              {listing.availableRooms} room{listing.availableRooms > 1 ? 's' : ''} available
            </span>
          )}
        </div>

        {(listing.facilities ?? []).length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {listing.facilities.slice(0, 3).map((id) => (
              <li key={id} className="rounded-lg bg-cream/70 px-2.5 py-1 text-xs text-charcoal">
                {facilityLabel(id)}
              </li>
            ))}
            {listing.facilities.length > 3 && (
              <li className="px-1 py-1 text-xs text-charcoal/70">+{listing.facilities.length - 3} more</li>
            )}
          </ul>
        )}

        <p className="mt-3 text-xs text-charcoal/60">
          Availability updated: {formatDate(listing.availabilityUpdatedAt)}
        </p>

        <Button to={`/accommodation/${listing.id}`} className="mt-4">
          View Details
        </Button>
      </div>
    </article>
  )
}

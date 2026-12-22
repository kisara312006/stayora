import { toDate } from './format'

export const OPEN_STATUSES = ['pending', 'accepted']
export const isOpen = (reservation) => OPEN_STATUSES.includes(reservation.status)

const labels = {
  pending: 'Request pending',
  accepted: 'Reservation accepted',
  rejected: 'Rejected',
  cancelled_by_finder: 'Cancelled by finder',
  cancelled_by_owner: 'Cancelled by owner',
  expired: 'Expired',
  completed: 'Completed',
}
export const statusLabel = (status) => labels[status] ?? status

const closures = {
  listing_deactivated: 'The owner stopped offering this listing.',
  listing_rented: 'This listing was rented to someone else.',
  expired: 'The 72-hour hold ended without a rental.',
}
export const closureNote = (reservation) => closures[reservation.closedReason] ?? ''

// An accepted reservation can be past its time for a few minutes before the
// scheduled job tidies it up.
export function isPastExpiry(reservation, now) {
  if (reservation.status !== 'accepted') return false
  const end = toDate(reservation.expiresAt)
  return Boolean(end) && end.getTime() <= now
}

export function timeLeft(expiresAt, now) {
  const end = toDate(expiresAt)
  if (!end) return ''
  const minutes = Math.floor((end.getTime() - now) / 60000)
  if (minutes <= 0) return 'Expired'
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  if (days > 0) return `${days}d ${hours}h left`
  if (hours > 0) return `${hours}h ${minutes % 60}m left`
  return `${minutes}m left`
}

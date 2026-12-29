import { useEffect, useState } from 'react'
import { subscribeReservations } from '../services/reservationService'

function useReservations(field, uid) {
  const [result, setResult] = useState({ uid: null, items: [], error: false })

  useEffect(() => {
    if (!uid) return undefined
    return subscribeReservations(
      field,
      uid,
      (items) => setResult({ uid, items, error: false }),
      (error) => {
        console.error('Could not load reservations:', error.code)
        setResult({ uid, items: [], error: true })
      },
    )
  }, [field, uid])

  const loading = Boolean(uid) && result.uid !== uid
  return {
    reservations: loading ? [] : result.items,
    loading,
    error: !loading && result.error,
  }
}

export const useFinderReservations = (uid) => useReservations('finderId', uid)
export const useOwnerReservations = (uid) => useReservations('ownerId', uid)
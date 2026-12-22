import { expireDue } from './_lib/reservations.mjs'

// Runs every 15 minutes (UTC) on the deployed site and releases reservations whose time is up.
export default async () => {
  const count = await expireDue()
  console.log(`Expired ${count} reservation(s).`)
}

export const config = {
  schedule: '*/15 * * * *',
}
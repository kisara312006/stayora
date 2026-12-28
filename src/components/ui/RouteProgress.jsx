import { useLocation } from 'react-router-dom'

// A thin bar that sweeps across the top every time you move to another page.
// The new key restarts the animation on each navigation. It is a visual cue only.
export default function RouteProgress() {
  const { key } = useLocation()
  return <div key={key} className="route-progress" aria-hidden="true" />
}

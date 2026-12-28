export default function ListingCardSkeleton() {
  return (
    <div aria-hidden="true" className="bg-surface overflow-hidden rounded-2xl border border-taupe">
      <div className="shimmer h-44" />
      <div className="space-y-3 p-5">
        <div className="shimmer h-3 w-1/3 rounded" />
        <div className="shimmer h-5 w-3/4 rounded" />
        <div className="shimmer h-4 w-1/2 rounded" />
        <div className="shimmer h-6 w-1/3 rounded" />
        <div className="shimmer h-10 rounded-xl" />
      </div>
    </div>
  )
}

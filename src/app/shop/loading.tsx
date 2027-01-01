export default function Loading() {
  return (
    <div className="wrap py-12" role="status" aria-label="Loading">
      <div className="h-10 w-56 animate-pulse rounded-lg bg-sand" />
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-sand" />)}</div>
    </div>
  );
}

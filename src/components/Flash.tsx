export function Flash({ done, error }: { done?: string; error?: string }) {
  if (error) return <p role="alert" className="notice mb-5">{error}</p>;
  return done ? <p role="status" className="mb-5 rounded-xl bg-moss px-4 py-3 text-sm font-semibold text-forest">{done}</p> : null;
}

import Link from "next/link";
export default function NotFound() {
  return (
    <div className="wrap py-24 text-center">
      <h1 className="h1">We couldn't find that page</h1>
      <p className="mt-3 text-muted">The listing may have been removed.</p>
      <Link href="/shop" className="btn btn-primary mt-6">Browse pets</Link>
    </div>
  );
}

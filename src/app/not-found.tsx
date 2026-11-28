import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
      <div className="max-w-md text-center">
        <div className="text-sm font-semibold text-red-700">404</div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-stone-950">Page not found</h1>
        <p className="mt-3 text-stone-600">
          The page you&apos;re looking for doesn&apos;t exist or the link may be invalid.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-600"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}

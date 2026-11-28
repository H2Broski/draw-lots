import { notFound } from "next/navigation";
import { connection } from "next/server";
import { WishlistEditor } from "@/components/reveal/wishlist-editor";
import { getRevealByToken } from "@/lib/auth";

export const instant = false;

function fmtDate(iso: Date | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString();
}

export default async function RevealPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  await connection();
  const { token } = await params;
  const data = await getRevealByToken(token);
  if (!data) notFound();

  const { participant, event, assignment } = data;
  const receiver = assignment?.receiver;
  const budget =
    event.budgetAmount && event.currency
      ? `${event.currency} ${event.budgetAmount}`
      : null;

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-red-50 via-stone-50 to-stone-100 px-4 py-10 sm:px-6">
      <main className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-2xl border bg-white p-6 shadow-sm sm:p-8">
          <div className="inline-flex rounded-full bg-red-50 px-3 py-1 text-sm font-medium text-red-700">
            {event.name}
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-950">
            Hi {participant.name}!
          </h1>
          <p className="mt-2 text-stone-600">
            Here&apos;s your private gift exchange details.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-stone-50 p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-stone-500">Event date</div>
              <div className="mt-1 text-sm font-medium text-stone-900">{fmtDate(event.eventDate) ?? "To be announced"}</div>
            </div>
            <div className="rounded-xl bg-stone-50 p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-stone-500">Budget</div>
              <div className="mt-1 text-sm font-medium text-stone-900">{budget ?? "No budget set"}</div>
            </div>
          </div>

          {event.notes && (
            <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
              <div className="font-medium">Event notes</div>
              <p className="mt-1 whitespace-pre-wrap">{event.notes}</p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-semibold text-stone-900">Your assignment</h2>
          {receiver ? (
            <div className="mt-4">
              <p className="text-sm text-stone-600">You are giving a gift to:</p>
              <div className="mt-2 rounded-xl bg-red-700 px-5 py-4 text-2xl font-bold text-white">
                {receiver.name}
              </div>
              <div className="mt-4 rounded-xl border p-4">
                <div className="text-sm font-medium text-stone-900">Their wishlist</div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-stone-600">
                  {receiver.wishlist || "No wishlist added yet. Check back later!"}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl bg-stone-50 p-4 text-sm text-stone-600">
              The draw hasn&apos;t been run yet. Check back later once the organizer draws names.
            </div>
          )}
        </div>

        <WishlistEditor token={token} initialWishlist={participant.wishlist} />
      </main>
    </div>
  );
}

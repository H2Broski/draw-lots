import { CreateEventForm } from "@/components/create-event-form";

export default function Home() {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-red-50 via-stone-50 to-stone-100">
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_480px] lg:items-start">
          <div className="max-w-2xl">
            <div className="inline-flex rounded-full border border-red-200 bg-white px-3 py-1 text-sm font-medium text-red-700 shadow-sm">
              Gift exchange made simple
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-stone-950 sm:text-5xl">
              Draw names online for your Christmas party.
            </h1>
            <p className="mt-5 text-lg leading-8 text-stone-600">
              Create an event, add participants, set a budget, and share private reveal links.
              No accounts needed - perfect for groups who can&apos;t meet in person.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                { title: "Private links", desc: "Each person gets their own secret reveal link." },
                { title: "Wishlists", desc: "Participants can add wishlists after opening their link." },
                { title: "Fair draws", desc: "No self-draws, optional exclusions, redraw anytime." },
              ].map((item) => (
                <div key={item.title} className="rounded-xl border bg-white/80 p-4 shadow-sm">
                  <div className="font-semibold text-stone-900">{item.title}</div>
                  <div className="mt-1 text-sm text-stone-600">{item.desc}</div>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <strong>Tip:</strong> After creating an event, save your admin link. It&apos;s the only way to manage your draw.
            </div>
          </div>

          <CreateEventForm />
        </div>
      </main>
    </div>
  );
}

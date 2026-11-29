"use client";

import { useState } from "react";

type FormState = {
  name: string;
  eventDate: string;
  budgetAmount: string;
  currency: string;
  notes: string;
  privacyMode: "secret" | "organizer_visible";
  organizerEmail: string;
};

const initial: FormState = {
  name: "",
  eventDate: "",
  budgetAmount: "",
  currency: "USD",
  notes: "",
  privacyMode: "secret",
  organizerEmail: "",
};

export function CreateEventForm() {
  const [form, setForm] = useState<FormState>(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ adminUrl: string; adminPath: string } | null>(null);
  const [copied, setCopied] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const payload = {
        ...form,
        eventDate: form.eventDate ? new Date(form.eventDate).toISOString() : "",
      };
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create event");
      setResult({ adminUrl: data.adminUrl, adminPath: data.adminPath });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function copyLink() {
    if (!result) return;
    await navigator.clipboard.writeText(result.adminUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (result) {
    return (
      <div className="rounded-2xl border bg-white p-6 shadow-sm">
        <div className="mb-4 inline-flex rounded-full bg-green-50 px-3 py-1 text-sm font-medium text-green-700">
          Event created
        </div>
        <h2 className="text-xl font-semibold text-stone-900">Save your admin link</h2>
        <p className="mt-2 text-sm text-stone-600">
          This link controls your event. It is shown only once. Save it somewhere safe before leaving this page.
        </p>
        <div className="mt-4 rounded-xl border bg-stone-50 p-3">
          <p className="break-all font-mono text-sm text-stone-800">{result.adminUrl}</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={copyLink}
            className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
          >
            {copied ? "Copied!" : "Copy admin link"}
          </button>
          <a
            href={result.adminPath}
            className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-600"
          >
            Open admin dashboard
          </a>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-stone-900">Create a gift exchange</h2>
      <p className="mt-1 text-sm text-stone-600">Set up your event, then add participants and draw names.</p>

      <div className="mt-6 grid gap-4">
        <label className="grid gap-1.5">
          <span className="text-sm font-medium">Event name *</span>
          <input
            required
            maxLength={120}
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            className="rounded-lg border px-3 py-2 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
            placeholder="Christmas Party 2026"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Event date</span>
            <input
              type="datetime-local"
              value={form.eventDate}
              onChange={(e) => update("eventDate", e.target.value)}
              className="rounded-lg border px-3 py-2 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Organizer email (optional)</span>
            <input
              type="email"
              value={form.organizerEmail}
              onChange={(e) => update("organizerEmail", e.target.value)}
              className="rounded-lg border px-3 py-2 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
              placeholder="you@example.com"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Budget</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.budgetAmount}
              onChange={(e) => update("budgetAmount", e.target.value)}
              className="rounded-lg border px-3 py-2 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
              placeholder="500"
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Currency</span>
            <input
              value={form.currency}
              onChange={(e) => update("currency", e.target.value.toUpperCase())}
              maxLength={10}
              className="rounded-lg border px-3 py-2 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
              placeholder="USD"
            />
          </label>
        </div>

        <label className="grid gap-1.5">
          <span className="text-sm font-medium">Privacy</span>
          <select
            value={form.privacyMode}
            onChange={(e) => update("privacyMode", e.target.value as FormState["privacyMode"])}
            className="rounded-lg border px-3 py-2 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
          >
            <option value="secret">Keep pairings secret from organizer (recommended)</option>
            <option value="organizer_visible">Organizer can view pairings</option>
          </select>
        </label>

        <label className="grid gap-1.5">
          <span className="text-sm font-medium">Notes</span>
          <textarea
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
            maxLength={2000}
            rows={3}
            className="rounded-lg border px-3 py-2 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
            placeholder="Bring wrapped gifts. Have fun!"
          />
        </label>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-60"
        >
          {loading ? "Creating..." : "Create event"}
        </button>
      </div>
    </form>
  );
}

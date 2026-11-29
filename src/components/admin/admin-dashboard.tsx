"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type PrivacyMode = "secret" | "organizer_visible";
type EventStatus = "draft" | "drawn";

type EventData = {
  id: string;
  name: string;
  eventDate: string | null;
  budgetAmount: string | null;
  currency: string;
  notes: string;
  privacyMode: PrivacyMode;
  organizerEmail: string | null;
  status: EventStatus;
  drawnAt: string | null;
};

type Participant = {
  id: string;
  name: string;
  contactEmail: string | null;
  wishlist: string;
  revealToken: string;
};

type Exclusion = {
  id: string;
  giverParticipantId: string;
  blockedParticipantId: string;
};

type Props = {
  adminToken: string;
  event: EventData;
  participants: Participant[];
  exclusions: Exclusion[];
  assignments: Record<string, string>;
  canViewAssignments: boolean;
};

function fmtDate(iso: string | null) {
  if (!iso) return "No date set";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "No date set";
  return d.toLocaleString();
}

function toDateTimeLocal(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || "Request failed");
  return data as T;
}

export function AdminDashboard({
  adminToken,
  event,
  participants,
  exclusions,
  assignments,
  canViewAssignments,
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [settings, setSettings] = useState({
    name: event.name,
    eventDate: toDateTimeLocal(event.eventDate),
    budgetAmount: event.budgetAmount ?? "",
    currency: event.currency,
    notes: event.notes,
    privacyMode: event.privacyMode,
    organizerEmail: event.organizerEmail ?? "",
  });

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [bulkNames, setBulkNames] = useState("");
  const [giverId, setGiverId] = useState("");
  const [blockedId, setBlockedId] = useState("");

  const base = `/api/admin/${adminToken}`;

  const participantById = useMemo(() => new Map(participants.map((p) => [p.id, p])), [participants]);

  function flash(type: "ok" | "err", text: string) {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  }

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    setMessage(null);
    try {
      await fn();
      router.refresh();
    } catch (e) {
      flash("err", e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(null);
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    await run("settings", async () => {
      const payload = {
        ...settings,
        eventDate: settings.eventDate ? new Date(settings.eventDate).toISOString() : "",
      };
      await api(`${base}/event`, { method: "PATCH", body: JSON.stringify(payload) });
      flash("ok", "Event settings saved.");
    });
  }

  async function addParticipant(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    await run("add", async () => {
      const data = await api<{ drawReset?: boolean }>(`${base}/participants`, {
        method: "POST",
        body: JSON.stringify({ name: newName, contactEmail: newEmail, wishlist: "" }),
      });
      setNewName("");
      setNewEmail("");
      flash("ok", data.drawReset ? "Participant added. Draw was reset." : "Participant added.");
    });
  }

  async function addBulk(e: React.FormEvent) {
    e.preventDefault();
    if (!bulkNames.trim()) return;
    await run("bulk", async () => {
      const data = await api<{ count: number; drawReset?: boolean }>(`${base}/participants/bulk`, {
        method: "POST",
        body: JSON.stringify({ names: bulkNames }),
      });
      setBulkNames("");
      flash("ok", `Added ${data.count} participants.${data.drawReset ? " Draw was reset." : ""}`);
    });
  }

  async function removeParticipant(id: string) {
    if (!confirm("Remove this participant? This will reset the draw if one exists.")) return;
    await run(`del-${id}`, async () => {
      const data = await api<{ drawReset?: boolean }>(`${base}/participants/${id}`, { method: "DELETE" });
      flash("ok", data.drawReset ? "Participant removed. Draw was reset." : "Participant removed.");
    });
  }

  async function addExclusion(e: React.FormEvent) {
    e.preventDefault();
    if (!giverId || !blockedId) return;
    if (giverId === blockedId) return flash("err", "Choose two different participants.");
    await run("exclusion", async () => {
      const data = await api<{ drawReset?: boolean }>(`${base}/exclusions`, {
        method: "POST",
        body: JSON.stringify({ giverId, blockedId }),
      });
      setGiverId("");
      setBlockedId("");
      flash("ok", data.drawReset ? "Exclusion added. Draw was reset." : "Exclusion added.");
    });
  }

  async function removeExclusion(id: string) {
    await run(`ex-${id}`, async () => {
      const data = await api<{ drawReset?: boolean }>(`${base}/exclusions/${id}`, { method: "DELETE" });
      flash("ok", data.drawReset ? "Exclusion removed. Draw was reset." : "Exclusion removed.");
    });
  }

  async function runDraw() {
    const force = event.status === "drawn";
    if (force && !confirm("Redraw will replace existing assignments. Previously shared links will show new results. Continue?")) {
      return;
    }
    await run("draw", async () => {
      await api(`${base}/draw`, { method: "POST", body: JSON.stringify({ force }) });
      flash("ok", force ? "Redraw complete." : "Draw complete.");
    });
  }

  async function copy(text: string, label: string) {
    await navigator.clipboard.writeText(text);
    flash("ok", `${label} copied.`);
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-sm font-medium text-red-700">Admin dashboard</div>
            <h1 className="text-3xl font-bold tracking-tight text-stone-950">{event.name}</h1>
            <p className="mt-1 text-sm text-stone-600">
              {fmtDate(event.eventDate)} · Budget: {event.budgetAmount ? `${event.currency} ${event.budgetAmount}` : "Not set"} · {participants.length} participants
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${event.status === "drawn" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
              {event.status === "drawn" ? "Drawn" : "Draft"}
            </span>
            <span className="rounded-full bg-stone-200 px-3 py-1 text-xs font-semibold text-stone-700">
              {event.privacyMode === "secret" ? "Secret from organizer" : "Organizer can view"}
            </span>
          </div>
        </div>

        {message && (
          <div className={`mb-6 rounded-xl px-4 py-3 text-sm ${message.type === "ok" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
            {message.text}
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Event settings</h2>
            <form onSubmit={saveSettings} className="mt-4 grid gap-4">
              <label className="grid gap-1.5 text-sm">
                <span className="font-medium">Event name</span>
                <input className="rounded-lg border px-3 py-2" value={settings.name} onChange={(e) => setSettings({ ...settings, name: e.target.value })} required />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm">
                  <span className="font-medium">Date/time</span>
                  <input type="datetime-local" className="rounded-lg border px-3 py-2" value={settings.eventDate} onChange={(e) => setSettings({ ...settings, eventDate: e.target.value })} />
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span className="font-medium">Organizer email</span>
                  <input type="email" className="rounded-lg border px-3 py-2" value={settings.organizerEmail} onChange={(e) => setSettings({ ...settings, organizerEmail: e.target.value })} />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
                <label className="grid gap-1.5 text-sm">
                  <span className="font-medium">Budget</span>
                  <input type="number" min="0" step="0.01" className="rounded-lg border px-3 py-2" value={settings.budgetAmount} onChange={(e) => setSettings({ ...settings, budgetAmount: e.target.value })} />
                </label>
                <label className="grid gap-1.5 text-sm">
                  <span className="font-medium">Currency</span>
                  <input className="rounded-lg border px-3 py-2" value={settings.currency} onChange={(e) => setSettings({ ...settings, currency: e.target.value.toUpperCase() })} />
                </label>
              </div>
              <label className="grid gap-1.5 text-sm">
                <span className="font-medium">Privacy</span>
                <select className="rounded-lg border px-3 py-2" value={settings.privacyMode} onChange={(e) => setSettings({ ...settings, privacyMode: e.target.value as PrivacyMode })}>
                  <option value="secret">Keep pairings secret from organizer</option>
                  <option value="organizer_visible">Organizer can view pairings</option>
                </select>
              </label>
              <label className="grid gap-1.5 text-sm">
                <span className="font-medium">Notes</span>
                <textarea rows={3} className="rounded-lg border px-3 py-2" value={settings.notes} onChange={(e) => setSettings({ ...settings, notes: e.target.value })} />
              </label>
              <button disabled={busy === "settings"} className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60">
                {busy === "settings" ? "Saving..." : "Save settings"}
              </button>
            </form>
          </section>

          <section className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">Draw</h2>
            <p className="mt-1 text-sm text-stone-600">
              Run the draw once participants are ready. No self-draws are allowed. Exclusions are respected.
            </p>
            <div className="mt-4 rounded-xl bg-stone-50 p-4 text-sm text-stone-700">
              <div>Status: <strong>{event.status === "drawn" ? "Drawn" : "Not drawn"}</strong></div>
              {event.drawnAt && <div>Last draw: {fmtDate(event.drawnAt)}</div>}
              <div>Participants: {participants.length}</div>
              <div>Exclusions: {exclusions.length}</div>
            </div>
            <button
              onClick={runDraw}
              disabled={busy === "draw" || participants.length < 2}
              className="mt-4 w-full rounded-lg bg-red-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-60"
            >
              {busy === "draw" ? "Running draw..." : event.status === "drawn" ? "Redraw names" : "Draw names"}
            </button>
            {participants.length < 2 && <p className="mt-2 text-xs text-amber-700">Add at least 2 participants to run a draw.</p>}
            {event.status === "drawn" && <p className="mt-2 text-xs text-stone-500">Redrawing replaces existing assignments. Shared links will show the new result.</p>}
          </section>
        </div>

        <section className="mt-6 rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Participants</h2>
          <p className="mt-1 text-sm text-stone-600">Add participants individually or bulk paste names. Changes after a draw will reset assignments.</p>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <form onSubmit={addParticipant} className="rounded-xl border p-4">
              <div className="text-sm font-medium">Add participant</div>
              <div className="mt-3 grid gap-3">
                <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Name" value={newName} onChange={(e) => setNewName(e.target.value)} />
                <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Email (optional, reference only)" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
                <button disabled={busy === "add"} className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60">{busy === "add" ? "Adding..." : "Add"}</button>
              </div>
            </form>
            <form onSubmit={addBulk} className="rounded-xl border p-4">
              <div className="text-sm font-medium">Bulk add</div>
              <textarea className="mt-3 w-full rounded-lg border px-3 py-2 text-sm" rows={4} placeholder={"One name per line\nAlice\nBob\nCharlie"} value={bulkNames} onChange={(e) => setBulkNames(e.target.value)} />
              <button disabled={busy === "bulk"} className="mt-3 rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60">{busy === "bulk" ? "Adding..." : "Add names"}</button>
            </form>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b text-stone-500">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Wishlist</th>
                  {canViewAssignments && <th className="py-2 pr-3">Assigned to</th>}
                  <th className="py-2 pr-3">Reveal link</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {participants.map((p) => {
                  const assignedId = assignments[p.id];
                  const assigned = assignedId ? participantById.get(assignedId) : null;
                  return (
                    <tr key={p.id} className="border-b align-top">
                      <td className="py-3 pr-3">
                        <div className="font-medium text-stone-900">{p.name}</div>
                        {p.contactEmail && <div className="text-xs text-stone-500">{p.contactEmail}</div>}
                      </td>
                      <td className="py-3 pr-3 max-w-xs text-stone-600">{p.wishlist || <span className="text-stone-400">No wishlist yet</span>}</td>
                      {canViewAssignments && <td className="py-3 pr-3 text-stone-700">{assigned?.name || <span className="text-stone-400">—</span>}</td>}
                      <td className="py-3 pr-3">
                        <button
                          onClick={() => copy(`${window.location.origin}/reveal/${p.revealToken}`, `${p.name}'s link`)}
                          className="rounded-md border px-2.5 py-1.5 text-xs font-medium hover:bg-stone-50"
                        >
                          Copy link
                        </button>
                      </td>
                      <td className="py-3">
                        <button onClick={() => removeParticipant(p.id)} disabled={busy === `del-${p.id}`} className="text-xs font-medium text-red-700 hover:text-red-600 disabled:opacity-60">
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {participants.length === 0 && (
                  <tr><td colSpan={canViewAssignments ? 5 : 4} className="py-6 text-center text-stone-500">No participants yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Exclusions</h2>
          <p className="mt-1 text-sm text-stone-600">Prevent specific pairings, like spouses or same household.</p>
          <form onSubmit={addExclusion} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <select className="rounded-lg border px-3 py-2 text-sm" value={giverId} onChange={(e) => setGiverId(e.target.value)}>
              <option value="">Giver...</option>
              {participants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="rounded-lg border px-3 py-2 text-sm" value={blockedId} onChange={(e) => setBlockedId(e.target.value)}>
              <option value="">Cannot draw...</option>
              {participants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button disabled={busy === "exclusion"} className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">Add exclusion</button>
          </form>
          <div className="mt-4 space-y-2">
            {exclusions.map((ex) => (
              <div key={ex.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                <span>
                  <strong>{participantById.get(ex.giverParticipantId)?.name ?? "Unknown"}</strong>
                  {" cannot draw "}
                  <strong>{participantById.get(ex.blockedParticipantId)?.name ?? "Unknown"}</strong>
                </span>
                <button onClick={() => removeExclusion(ex.id)} disabled={busy === `ex-${ex.id}`} className="text-xs font-medium text-red-700 disabled:opacity-60">Remove</button>
              </div>
            ))}
            {exclusions.length === 0 && <p className="text-sm text-stone-500">No exclusions.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}

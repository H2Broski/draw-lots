"use client";

import { useState } from "react";

export function WishlistEditor({
  token,
  initialWishlist,
}: {
  token: string;
  initialWishlist: string;
}) {
  const [wishlist, setWishlist] = useState(initialWishlist);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/reveal/${token}/wishlist`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishlist }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      setMsg("Wishlist saved.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-stone-900">Your wishlist</h2>
      <p className="mt-1 text-sm text-stone-600">
        Add ideas for your Secret Santa. Your giver can see this.
      </p>
      <textarea
        value={wishlist}
        onChange={(e) => setWishlist(e.target.value)}
        maxLength={2000}
        rows={4}
        className="mt-4 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
        placeholder="Example: books, coffee mug, socks (size M), favorite snacks..."
      />
      <div className="mt-3 flex items-center gap-3">
        <button
          onClick={save}
          disabled={saving}
          className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save wishlist"}
        </button>
        {msg && <span className="text-sm text-stone-600">{msg}</span>}
      </div>
    </div>
  );
}

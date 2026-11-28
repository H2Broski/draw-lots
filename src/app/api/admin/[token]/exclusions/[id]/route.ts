import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getEventByAdminToken } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { assignments, events, exclusions } from "@/lib/db/schema";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ token: string; id: string }> },
) {
  try {
    const { token, id } = await params;
    const event = await getEventByAdminToken(token);
    if (!event) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const db = getDb();
    const [deleted] = await db
      .delete(exclusions)
      .where(and(eq(exclusions.id, id), eq(exclusions.eventId, event.id)))
      .returning({ id: exclusions.id });

    if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (event.status === "drawn") {
      await db.delete(assignments).where(eq(assignments.eventId, event.id));
      await db
        .update(events)
        .set({ status: "draft", drawnAt: null, updatedAt: new Date() })
        .where(eq(events.id, event.id));
    }

    return NextResponse.json({ ok: true, drawReset: event.status === "drawn" });
  } catch (error) {
    console.error("Delete exclusion error", error);
    return NextResponse.json({ error: "Failed to delete exclusion" }, { status: 500 });
  }
}

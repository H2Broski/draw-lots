import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getEventByAdminToken } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { assignments, events, participants } from "@/lib/db/schema";
import { participantSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ token: string; id: string }> },
) {
  try {
    const { token, id } = await params;
    const event = await getEventByAdminToken(token);
    if (!event) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const parsed = participantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const db = getDb();
    const [updated] = await db
      .update(participants)
      .set({
        name: parsed.data.name,
        contactEmail: parsed.data.contactEmail || null,
        wishlist: parsed.data.wishlist || "",
        updatedAt: new Date(),
      })
      .where(and(eq(participants.id, id), eq(participants.eventId, event.id)))
      .returning();

    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ participant: updated });
  } catch (error) {
    console.error("Update participant error", error);
    return NextResponse.json({ error: "Failed to update participant" }, { status: 500 });
  }
}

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
      .delete(participants)
      .where(and(eq(participants.id, id), eq(participants.eventId, event.id)))
      .returning({ id: participants.id });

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
    console.error("Delete participant error", error);
    return NextResponse.json({ error: "Failed to delete participant" }, { status: 500 });
  }
}

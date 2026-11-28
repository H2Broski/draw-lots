import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getEventByAdminToken } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { assignments, events, exclusions, participants } from "@/lib/db/schema";
import { exclusionSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const event = await getEventByAdminToken(token);
    if (!event) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const parsed = exclusionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const { giverId, blockedId } = parsed.data;
    if (giverId === blockedId) {
      return NextResponse.json({ error: "A participant cannot exclude themselves" }, { status: 400 });
    }

    const db = getDb();
    const eventParticipants = await db.query.participants.findMany({
      where: eq(participants.eventId, event.id),
      columns: { id: true },
    });
    const ids = new Set(eventParticipants.map((p) => p.id));
    if (!ids.has(giverId) || !ids.has(blockedId)) {
      return NextResponse.json({ error: "Invalid participants" }, { status: 400 });
    }

    const [created] = await db
      .insert(exclusions)
      .values({ eventId: event.id, giverParticipantId: giverId, blockedParticipantId: blockedId })
      .onConflictDoNothing()
      .returning();

    if (event.status === "drawn") {
      await db.delete(assignments).where(eq(assignments.eventId, event.id));
      await db
        .update(events)
        .set({ status: "draft", drawnAt: null, updatedAt: new Date() })
        .where(eq(events.id, event.id));
    }

    return NextResponse.json({ exclusion: created ?? null, drawReset: event.status === "drawn" });
  } catch (error) {
    console.error("Add exclusion error", error);
    return NextResponse.json({ error: "Failed to add exclusion" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getEventByAdminToken } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { assignments, events, exclusions, participants } from "@/lib/db/schema";
import { generateDraw } from "@/lib/draw";
import { drawSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const event = await getEventByAdminToken(token);
    if (!event) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const parsed = drawSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    if (event.status === "drawn" && !parsed.data.force) {
      return NextResponse.json(
        { error: "Draw already exists. Confirm redraw to replace existing assignments." },
        { status: 409 },
      );
    }

    const db = getDb();
    const eventParticipants = await db.query.participants.findMany({
      where: eq(participants.eventId, event.id),
      columns: { id: true },
    });
    const eventExclusions = await db.query.exclusions.findMany({
      where: eq(exclusions.eventId, event.id),
      columns: { giverParticipantId: true, blockedParticipantId: true },
    });

    const result = generateDraw(
      eventParticipants.map((p) => ({ id: p.id })),
      eventExclusions.map((e) => ({
        giverId: e.giverParticipantId,
        blockedId: e.blockedParticipantId,
      })),
    );

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const drawnAt = new Date();
    await db.transaction(async (tx) => {
      await tx.delete(assignments).where(eq(assignments.eventId, event.id));
      if (result.assignments.length > 0) {
        await tx.insert(assignments).values(
          result.assignments.map((a) => ({
            eventId: event.id,
            giverParticipantId: a.giverId,
            receiverParticipantId: a.receiverId,
            createdAt: drawnAt,
          })),
        );
      }
      await tx
        .update(events)
        .set({ status: "drawn", drawnAt, updatedAt: drawnAt })
        .where(eq(events.id, event.id));
    });

    return NextResponse.json({ ok: true, count: result.assignments.length, drawnAt });
  } catch (error) {
    console.error("Draw error", error);
    return NextResponse.json({ error: "Failed to run draw" }, { status: 500 });
  }
}
